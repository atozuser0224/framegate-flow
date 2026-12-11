use std::net::TcpStream;
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Manager, RunEvent};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

struct BackendChild(Mutex<Option<Child>>);

fn is_ws_bridge_alive() -> bool {
    TcpStream::connect_timeout(
        &"127.0.0.1:4821".parse().unwrap(),
        Duration::from_millis(250),
    )
    .is_ok()
}

fn find_project_root() -> Option<PathBuf> {
    if let Ok(cwd) = std::env::current_dir() {
        if cwd.join("server/ws-bridge.ts").exists() {
            return Some(cwd);
        }
        if let Some(parent) = cwd.parent() {
            if parent.join("server/ws-bridge.ts").exists() {
                return Some(parent.to_path_buf());
            }
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        let mut cur = exe.parent().map(|p| p.to_path_buf());
        for _ in 0..6 {
            if let Some(dir) = cur {
                if dir.join("server/ws-bridge.ts").exists() {
                    return Some(dir);
                }
                cur = dir.parent().map(|p| p.to_path_buf());
            }
        }
    }
    None
}

fn find_bundled_ws_bridge(app: &AppHandle) -> Option<PathBuf> {
    if let Ok(res_dir) = app.path().resource_dir() {
        let candidates = [
            res_dir.join("resources").join("ws-bridge.cjs"),
            res_dir.join("ws-bridge.cjs"),
        ];
        for cand in candidates {
            if cand.exists() {
                return Some(cand);
            }
        }
    }
    None
}

fn find_node_executable() -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        let mut candidates = vec![
            PathBuf::from(r"C:\Program Files\nodejs\node.exe"),
            PathBuf::from(r"C:\Program Files (x86)\nodejs\node.exe"),
        ];
        if let Ok(local_app) = std::env::var("LOCALAPPDATA") {
            candidates.push(PathBuf::from(local_app).join("Programs").join("nodejs").join("node.exe"));
        }
        for c in candidates {
            if c.exists() {
                return c;
            }
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        let candidates = [
            "/opt/homebrew/bin/node",
            "/usr/local/bin/node",
            "/usr/bin/node",
        ];
        for c in candidates {
            let p = PathBuf::from(c);
            if p.exists() {
                return p;
            }
        }
    }

    PathBuf::from("node")
}

fn spawn_ws_bridge_if_needed(app: &AppHandle) -> Option<Child> {
    if is_ws_bridge_alive() {
        return None;
    }

    let node_bin = find_node_executable();

    // 1. 소스 리포지토리 내부에서 실행 중이면 tsx + TypeScript 원본 서버 직접 실행
    if let Some(root) = find_project_root() {
        let tsx_cli = root.join("node_modules").join("tsx").join("dist").join("cli.mjs");
        let ws_entry = root.join("server").join("ws-bridge.ts");

        let mut cmd = if tsx_cli.exists() {
            let mut c = Command::new(&node_bin);
            c.arg(&tsx_cli).arg(&ws_entry);
            c
        } else {
            #[cfg(target_os = "windows")]
            {
                let mut c = Command::new("cmd");
                c.args(["/C", "npx.cmd", "tsx", "server/ws-bridge.ts"]);
                c
            }
            #[cfg(not(target_os = "windows"))]
            {
                let mut c = Command::new("npx");
                c.args(["tsx", "server/ws-bridge.ts"]);
                c
            }
        };

        #[cfg(target_os = "windows")]
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW

        return cmd
            .current_dir(&root)
            .env("FRAMEGATE_RUN_WS_BRIDGE", "1")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .ok();
    }

    // 2. 배포용 데스크톱 인스톨러(GitHub Release 등)로 설치된 경우 번들된 ws-bridge.cjs 실행
    if let Some(bundled) = find_bundled_ws_bridge(app) {
        let mut cmd = Command::new(&node_bin);
        cmd.arg(&bundled);
        cmd.env("FRAMEGATE_RUN_WS_BRIDGE", "1");

        if let Ok(app_data) = app.path().app_data_dir() {
            let _ = std::fs::create_dir_all(&app_data);
            cmd.env("FRAMEGATE_DESIGN_DIR", app_data);
        }

        #[cfg(target_os = "windows")]
        cmd.creation_flags(0x0800_0000);

        return cmd
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .ok();
    }

    None
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .manage(BackendChild(Mutex::new(None)))
        .setup(|app| {
            let handle = app.handle();
            let child = spawn_ws_bridge_if_needed(handle);
            if let Some(c) = child {
                let state = app.state::<BackendChild>();
                if let Ok(mut guard) = state.0.lock() {
                    *guard = Some(c);
                }
                for _ in 0..25 {
                    if is_ws_bridge_alive() {
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(120));
                }
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building FrameGate Flow Desktop");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            let state = app_handle.state::<BackendChild>();
            if let Ok(mut guard) = state.0.lock() {
                if let Some(mut child) = guard.take() {
                    let _ = child.kill();
                    let _ = child.wait();
                }
            };
        }
    });
}
