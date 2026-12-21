//! Smart Output Lens detectors turning raw CLI output into structured UI views.

pub mod detector;

pub use detector::{LensKind, OutputLensMatch, detect_output_lens};
