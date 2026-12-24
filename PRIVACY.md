# PolishT privacy disclosure — development beta
PolishT has no developer-operated server, analytics or advertising in this build.
- **Submitted text:** When you click Polish it or Test connection, PolishT sends the submitted text, selected editing instructions and model ID over HTTPS to the AI provider you selected. That provider processes the request under its own policies. PolishT does not control provider retention or charges.
- **Credentials:** The user-entered API key is included in the provider authentication header. By default it is held in Chrome session storage, cleared on restart, reload or disable. Opt-in remembering stores the key locally in the Chrome profile, encrypted with AES-GCM. No key synchronization is used.
- **History:** Disabled by default. When enabled, the last 20 source/revised passages, mode and time stay in local storage, encrypted with AES-GCM. Clear from the history section or disable history in Settings. Removing the key also removes saved history.
- **Consent:** PolishT shows this data notice in Settings and does not capture, save a key or send anything until you accept it.
- **Encryption limits:** The encryption key is generated on your device and kept in the same browser profile. It protects stored values from casual reading, not from someone or malware controlling that profile.
- **Permissions:** activeTab and scripting allow user-invoked capture/replacement; contextMenus and sidePanel support writing interactions; storage saves preferences. Host grants are optional and provider-specific. The extension does not install a passive all-sites content script.
- **Sensitive content:** Password fields and detectable sensitive inputs are excluded. Detection is not exhaustive; users should not submit confidential, regulated or secret material without appropriate authorization.
- **Deletion:** Clear the key/history via Settings; remove the extension to remove remaining its local data. Revoke provider keys on the provider's dashboard when necessary.
- **Provider privacy:** Review the selected provider's terms and privacy settings before using PolishT. No real key is included with the extension.
## Limited Use
PolishT's use of information complies with the Chrome Web Store User Data Policy, including the Limited Use requirements. Data is used only to provide the writing features you request. It is sent only to the AI provider you select, is never sold or used for advertising or credit decisions, and the developer cannot read it.

## Contact
Questions or requests: https://github.com/cosmiccoder200x-sys/refyn/issues

This disclosure describes the current implementation; it is not a legal certification.
