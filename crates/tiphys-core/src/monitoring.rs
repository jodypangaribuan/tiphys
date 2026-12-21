//! Live sampling is separate from passive radar checks on connection.

use crate::connection::TargetId;
use std::time::{Duration, Instant};

/// Most recent observation. A missing measurement is never a zero reading.
#[derive(Debug)]
pub struct HostSample {
    /// Endpoint that produced the sample.
    pub target: TargetId,
    /// Local receipt time, independent of remote clock skew.
    pub received_at: Instant,
    /// CPU utilization in percent.
    pub cpu_percent: Option<f32>,
    /// Used physical memory in bytes.
    pub memory_used: Option<u64>,
    /// Used bytes for the selected filesystem.
    pub disk_used: Option<u64>,
    /// Incoming and outgoing bytes per second.
    pub network_rates: Option<(u64, u64)>,
    /// Time since the remote system booted.
    pub uptime: Option<Duration>,
}

impl HostSample {
    /// Stale telemetry cannot establish whether the host is online.
    #[must_use]
    pub fn is_current(&self, now: Instant, max_age: Duration) -> bool {
        now.checked_duration_since(self.received_at)
            .is_some_and(|age| age < max_age)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn is_current_should_reject_expired_and_future_samples() {
        let now = Instant::now();
        let interval = Duration::from_secs(5);
        let sample = HostSample {
            target: TargetId {
                workspace: "work".into(),
                id: "web".into(),
            },
            received_at: now + interval,
            cpu_percent: None,
            memory_used: None,
            disk_used: None,
            network_rates: None,
            uptime: None,
        };
        assert!(!sample.is_current(now, interval));
        assert!(sample.is_current(sample.received_at, interval));
        assert!(!sample.is_current(sample.received_at + interval, interval));
    }
}
