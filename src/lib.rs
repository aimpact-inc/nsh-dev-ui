#![doc = include_str!("../README.md")]

pub mod composer_core;

#[cfg(feature = "native")]
mod composer_native;
#[cfg(feature = "native")]
use nsh_core::prelude::{Registry, native_module};
#[cfg(feature = "native")]
use composer_native::ComposerCore;

#[cfg(feature = "native")]
#[native_module("dev-ui/native")]
fn native(registry: &mut Registry) {
    registry.module::<ComposerCore>();
}
