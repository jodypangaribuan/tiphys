//! Live sampling is separate from passive radar checks on connection.

use crate::connection::TargetId;
use std::collections::VecDeque;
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

/// Bounded in-memory ring buffer for high-frequency live host telemetry.
///
/// Keeping per-second samples in RAM avoids WAL write churn in the encrypted
/// SQLite vault; only pinned summaries belong in persistent `metric_baselines`.
#[derive(Debug)]
pub struct MetricRingBuffer {
    capacity: usize,
    samples: VecDeque<HostSample>,
}

impl MetricRingBuffer {
    /// Create a new ring buffer retaining at most `capacity` samples (minimum 1).
    #[must_use]
    pub fn new(capacity: usize) -> Self {
        let bounded = capacity.max(1);
        Self {
            capacity: bounded,
            samples: VecDeque::with_capacity(bounded),
        }
    }

    /// Push a sample, evicting the oldest entry when full.
    pub fn push(&mut self, sample: HostSample) {
        if self.samples.len() == self.capacity {
            self.samples.pop_front();
        }
        self.samples.push_back(sample);
    }

    /// Return the most recently pushed sample, if any.
    #[must_use]
    pub fn latest(&self) -> Option<&HostSample> {
        self.samples.back()
    }

    /// Return the number of retained samples.
    #[must_use]
    pub fn len(&self) -> usize {
        self.samples.len()
    }

    /// Return whether no samples are currently buffered.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.samples.is_empty()
    }

    /// Return the maximum number of samples this buffer retains.
    #[must_use]
    pub fn capacity(&self) -> usize {
        self.capacity
    }

    /// Iterate over retained samples from oldest to newest.
    pub fn iter(&self) -> impl Iterator<Item = &HostSample> {
        self.samples.iter()
    }

    /// Drop all samples older than `max_age` relative to `now`.
    pub fn evict_stale(&mut self, now: Instant, max_age: Duration) {
        self.samples
            .retain(|sample| sample.is_current(now, max_age));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_at(received_at: Instant, cpu: Option<f32>) -> HostSample {
        HostSample {
            target: TargetId {
                workspace: "work".into(),
                id: "web".into(),
            },
            received_at,
            cpu_percent: cpu,
            memory_used: None,
            disk_used: None,
            network_rates: None,
            uptime: None,
        }
    }

    #[test]
    fn is_current_should_reject_expired_and_future_samples() {
        let now = Instant::now();
        let interval = Duration::from_secs(5);
        let sample = sample_at(now + interval, None);
        assert!(!sample.is_current(now, interval));
        assert!(sample.is_current(sample.received_at, interval));
        assert!(!sample.is_current(sample.received_at + interval, interval));
    }

    #[test]
    fn ring_buffer_should_evict_oldest_when_capacity_exceeded() {
        let base = Instant::now();
        let mut buf = MetricRingBuffer::new(2);
        buf.push(sample_at(base, Some(10.0)));
        buf.push(sample_at(base + Duration::from_secs(1), Some(20.0)));
        buf.push(sample_at(base + Duration::from_secs(2), Some(30.0)));

        assert_eq!(buf.len(), 2);
        assert_eq!(buf.capacity(), 2);
        let cpus: Vec<Option<f32>> = buf.iter().map(|s| s.cpu_percent).collect();
        assert_eq!(cpus, vec![Some(20.0), Some(30.0)]);
        assert_eq!(buf.latest().and_then(|s| s.cpu_percent), Some(30.0));
    }

    #[test]
    fn ring_buffer_should_enforce_minimum_capacity_and_evict_stale() {
        let base = Instant::now();
        let mut buf = MetricRingBuffer::new(0);
        assert_eq!(buf.capacity(), 1);
        buf.push(sample_at(base, Some(15.0)));
        assert!(!buf.is_empty());

        buf.evict_stale(base + Duration::from_secs(10), Duration::from_secs(5));
        assert!(buf.is_empty());
    }
}
