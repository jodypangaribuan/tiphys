//! Desktop entry point for the shared tiphys application.

// Prevents an additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tiphys_lib::run();
}
