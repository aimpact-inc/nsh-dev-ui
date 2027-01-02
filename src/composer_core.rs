//! Host-independent Composer interaction rules. Hosts still own text, files,
//! execution, dictation and whether a running turn accepts another message.

/// Deliberate host choices, not inferred from the currently displayed UI.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ComposerPolicy {
    /// A ready attachment can be sent without a non-blank draft.
    pub attachment_only: bool,
    /// Send remains available while Stop is offered (e.g. a host queues input).
    pub send_while_running: bool,
    /// Stop is permitted even if sending is blocked.
    pub stop_when_blocked: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ComposerState {
    /// The host's whitespace-normalized draft is non-empty.
    pub has_text: bool,
    pub has_ready_attachment: bool,
    /// True for an empty tray; false while any included attachment is unfinished.
    pub all_attachments_ready: bool,
    pub running: bool,
    pub blocked: bool,
    pub listening: bool,
}

impl ComposerState {
    pub fn can_send(self, policy: ComposerPolicy) -> bool {
        !self.blocked
            && !self.listening
            && (!self.running || policy.send_while_running)
            && self.all_attachments_ready
            && (self.has_text || (policy.attachment_only && self.has_ready_attachment))
    }

    pub fn can_stop(self, policy: ComposerPolicy) -> bool {
        self.running && !self.listening && (!self.blocked || policy.stop_when_blocked)
    }
}

/// A file counts as ready only when transfer is complete and no read/error remains.
pub fn attachment_ready(percent: f64, reading: bool, failed: bool) -> bool {
    percent.is_finite() && percent >= 100.0 && !reading && !failed
}

#[cfg(test)]
mod tests {
    use super::*;

    const TSX_POLICY: ComposerPolicy = ComposerPolicy {
        attachment_only: false,
        send_while_running: false,
        stop_when_blocked: true,
    };
    const BOKI_POLICY: ComposerPolicy = ComposerPolicy {
        attachment_only: true,
        send_while_running: true,
        stop_when_blocked: false,
    };
    const EMPTY: ComposerState = ComposerState {
        has_text: false,
        has_ready_attachment: false,
        all_attachments_ready: true,
        running: false,
        blocked: false,
        listening: false,
    };

    #[test]
    fn host_policies_preserve_existing_send_and_stop_choices() {
        assert!(!EMPTY.can_send(TSX_POLICY));
        assert!(!EMPTY.can_send(BOKI_POLICY));
        let text = ComposerState { has_text: true, ..EMPTY };
        assert!(text.can_send(TSX_POLICY));
        assert!(text.can_send(BOKI_POLICY));
        let file = ComposerState { has_ready_attachment: true, ..EMPTY };
        assert!(!file.can_send(TSX_POLICY));
        assert!(file.can_send(BOKI_POLICY));
        let running = ComposerState { running: true, ..text };
        assert!(!running.can_send(TSX_POLICY));
        assert!(running.can_send(BOKI_POLICY));
        assert!(running.can_stop(TSX_POLICY));
        assert!(running.can_stop(BOKI_POLICY));
        let blocked = ComposerState { blocked: true, ..running };
        assert!(!blocked.can_send(TSX_POLICY));
        assert!(!blocked.can_send(BOKI_POLICY));
        assert!(blocked.can_stop(TSX_POLICY));
        assert!(!blocked.can_stop(BOKI_POLICY));
        assert!(!EMPTY.can_stop(TSX_POLICY));
    }

    #[test]
    fn unfinished_files_and_dictation_do_not_submit() {
        for policy in [TSX_POLICY, BOKI_POLICY] {
            let pending = ComposerState {
                has_text: true,
                has_ready_attachment: true,
                all_attachments_ready: false,
                ..EMPTY
            };
            assert!(!pending.can_send(policy));
            let listening = ComposerState { has_text: true, running: true, listening: true, ..EMPTY };
            assert!(!listening.can_send(policy));
            assert!(!listening.can_stop(policy));
        }
    }

    #[test]
    fn attachment_readiness_rejects_errors_and_non_finite_progress() {
        assert!(attachment_ready(100.0, false, false));
        assert!(!attachment_ready(99.9, false, false));
        assert!(!attachment_ready(100.0, true, false));
        assert!(!attachment_ready(100.0, false, true));
        for value in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert!(!attachment_ready(value, false, false));
        }
    }
}
