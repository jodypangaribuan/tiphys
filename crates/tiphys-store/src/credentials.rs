//! OS keyring credential storage abstraction (`macOS Keychain`, `Windows
//! Credential Manager`, `Linux Secret Service`).

use crate::error::Result;
use keyring::Entry;
use zeroize::Zeroizing;

/// Abstract store for the vault master key and host secret references.
pub trait CredentialStore: Send + Sync {
    /// Store or overwrite a secret under `(service, account)`.
    fn set_secret(&self, account: &str, secret: &str) -> Result<()>;

    /// Fetch a secret wrapped in [`Zeroizing`] so memory clears on drop.
    fn get_secret(&self, account: &str) -> Result<Zeroizing<String>>;

    /// Delete a stored secret.
    fn delete_secret(&self, account: &str) -> Result<()>;
}

/// OS-native keyring implementation backed by `keyring`.
#[derive(Debug, Clone)]
pub struct KeyringCredentialStore {
    service: String,
}

impl KeyringCredentialStore {
    /// Create a credential store scoped to a service identifier (for example `dev.tiphys.app`).
    #[must_use]
    pub fn new(service: impl Into<String>) -> Self {
        Self {
            service: service.into(),
        }
    }

    fn entry(&self, account: &str) -> Result<Entry> {
        Ok(Entry::new(&self.service, account)?)
    }
}

impl CredentialStore for KeyringCredentialStore {
    fn set_secret(&self, account: &str, secret: &str) -> Result<()> {
        self.entry(account)?.set_password(secret)?;
        Ok(())
    }

    fn get_secret(&self, account: &str) -> Result<Zeroizing<String>> {
        let value = self.entry(account)?.get_password()?;
        Ok(Zeroizing::new(value))
    }

    fn delete_secret(&self, account: &str) -> Result<()> {
        self.entry(account)?.delete_credential()?;
        Ok(())
    }
}
