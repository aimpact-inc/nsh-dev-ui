//! The TSX package uses this bridge instead of duplicating the Rust rules.

use crate::composer_core::{attachment_ready, ComposerPolicy, ComposerState};
use nsh_core::prelude::module;

#[module]
pub struct ComposerCore;

#[module]
impl ComposerCore {
    pub fn attachment_ready(percent: f64, reading: bool, failed: bool) -> bool {
        attachment_ready(percent, reading, failed)
    }

    /// The existing Dev UI TSX interaction policy: text required, send disabled
    /// while running, and Stop available during a blocked send.
    pub fn can_send(
        has_text: bool,
        all_attachments_ready: bool,
        running: bool,
        blocked: bool,
        listening: bool,
    ) -> bool {
        ComposerState {
            has_text,
            has_ready_attachment: false,
            all_attachments_ready,
            running,
            blocked,
            listening,
        }
        .can_send(TSX_POLICY)
    }

    pub fn can_stop(running: bool, blocked: bool, listening: bool) -> bool {
        ComposerState {
            has_text: false,
            has_ready_attachment: false,
            all_attachments_ready: true,
            running,
            blocked,
            listening,
        }
        .can_stop(TSX_POLICY)
    }
}

const TSX_POLICY: ComposerPolicy = ComposerPolicy {
    attachment_only: false,
    send_while_running: false,
    stop_when_blocked: true,
};
