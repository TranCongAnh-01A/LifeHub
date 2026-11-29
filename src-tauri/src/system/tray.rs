use chrono::Utc;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Listener, Manager};

use crate::clock::SystemClock;
use crate::db::Db;
use crate::modules::dashboard::application as dashboard;
use crate::modules::settings::commands::SettingsState;
use crate::modules::settings::domain::Language;
use crate::modules::tasks::timectx::TimeCtx;
use crate::reminders::scheduler::SchedulerHandle;

use super::windows::{navigate, request_exit, show_main, show_quick_capture};

const TRAY_ID: &str = "main";
const TASK_PREFIX: &str = "task:";
const MAX_TRAY_TASKS: usize = 5;

/// (id, tiêu đề) của tối đa 5 Task đầu trong "Hôm nay".
fn today_tasks(app: &AppHandle) -> Vec<(String, String)> {
    let (Some(db), Some(settings)) = (app.try_state::<Db>(), app.try_state::<SettingsState>())
    else {
        return Vec::new();
    };
    let Ok(conn) = db.lock() else {
        return Vec::new();
    };
    let ctx = TimeCtx::new(&settings.get().timezone, Utc::now());
    dashboard::today(&conn, &SystemClock, &ctx)
        .map(|v| {
            v.today
                .into_iter()
                .take(MAX_TRAY_TASKS)
                .map(|t| (t.id, t.title))
                .collect()
        })
        .unwrap_or_default()
}

/// Chuỗi cố định của menu khay theo ngôn ngữ trong Settings (UX-18).
struct Labels {
    open: &'static str,
    capture: &'static str,
    today: &'static str,
    today_empty: &'static str,
    pause: &'static str,
    quit: &'static str,
}

fn labels(lang: Language) -> Labels {
    match lang {
        Language::Vi => Labels {
            open: "Mở LifeHub",
            capture: "Ghi nhanh",
            today: "Việc hôm nay",
            today_empty: "Không có việc nào",
            pause: "Tạm dừng thông báo",
            quit: "Thoát",
        },
        Language::En => Labels {
            open: "Open LifeHub",
            capture: "Quick capture",
            today: "Today's tasks",
            today_empty: "No tasks today",
            pause: "Pause notifications",
            quit: "Quit",
        },
    }
}

fn current_language(app: &AppHandle) -> Language {
    app.try_state::<SettingsState>()
        .map_or(Language::Vi, |s| s.get().language)
}

fn shorten(title: &str) -> String {
    let t: String = title.chars().take(50).collect();
    if title.chars().count() > 50 {
        format!("{t}…")
    } else {
        t
    }
}

fn build_menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let l = labels(current_language(app));
    let open = MenuItem::with_id(app, "open", l.open, true, None::<&str>)?;
    let capture = MenuItem::with_id(app, "capture", l.capture, true, None::<&str>)?;

    let today = Submenu::with_id(app, "today", l.today, true)?;
    let tasks = today_tasks(app);
    if tasks.is_empty() {
        today.append(&MenuItem::with_id(
            app,
            "today-empty",
            l.today_empty,
            false,
            None::<&str>,
        )?)?;
    }
    for (id, title) in tasks {
        today.append(&MenuItem::with_id(
            app,
            format!("{TASK_PREFIX}{id}"),
            shorten(&title),
            true,
            None::<&str>,
        )?)?;
    }

    let paused = app
        .try_state::<SchedulerHandle>()
        .is_some_and(|h| h.is_paused());
    let pause = CheckMenuItem::with_id(app, "pause", l.pause, true, paused, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", l.quit, true, None::<&str>)?;
    Menu::with_items(
        app,
        &[
            &open,
            &capture,
            &today,
            &PredefinedMenuItem::separator(app)?,
            &pause,
            &PredefinedMenuItem::separator(app)?,
            &quit,
        ],
    )
}

/// Dựng lại menu khay (danh sách "Việc hôm nay" đổi theo dữ liệu).
pub fn refresh(app: &AppHandle) {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return;
    };
    match build_menu(app) {
        Ok(menu) => {
            if let Err(e) = tray.set_menu(Some(menu)) {
                tracing::warn!(error = %e, "không cập nhật được menu khay");
            }
        }
        Err(e) => tracing::warn!(error = %e, "không dựng được menu khay"),
    }
}

/// Khay hệ thống: Mở, Ghi nhanh, Việc hôm nay, Tạm dừng thông báo, Thoát.
/// Bấm trái vào biểu tượng = mở cửa sổ chính.
pub fn init(app: &App) -> tauri::Result<()> {
    let menu = build_menu(app.handle())?;
    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("LifeHub")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main(app),
            "capture" => show_quick_capture(app),
            "pause" => {
                // Ô đánh dấu tự đổi trạng thái khi bấm; trạng thái thật nằm ở scheduler.
                if let Some(h) = app.try_state::<SchedulerHandle>() {
                    h.set_paused(!h.is_paused());
                }
            }
            "quit" => request_exit(app),
            other => {
                if let Some(id) = other.strip_prefix(TASK_PREFIX) {
                    navigate(app, &format!("/tasks/{id}"));
                }
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;

    // Task đổi thì làm mới "Việc hôm nay".
    let handle = app.handle().clone();
    app.listen("entity-changed", move |event| {
        if event.payload().contains("\"entity\":\"task\"") {
            refresh(&handle);
        }
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn labels_follow_language() {
        assert_eq!(labels(Language::Vi).quit, "Thoát");
        assert_eq!(labels(Language::En).quit, "Quit");
        assert_ne!(labels(Language::Vi).open, labels(Language::En).open);
    }
}
