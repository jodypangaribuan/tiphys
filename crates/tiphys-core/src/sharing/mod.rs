//! Ephemeral "Borrow My Access" read-only TTL session policies.

pub mod policy;

pub use policy::{SharePolicy, is_command_allowed_readonly};
