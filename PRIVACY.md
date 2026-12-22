# Refyn privacy disclosure — development beta
Refyn has no developer-operated server, analytics or advertising in this build.
- **Submitted text:** When you click Refine or Test connection, Refyn sends the submitted text, selected editing instructions and model ID over HTTPS to the AI provider you selected. That provider processes the request under its own policies. Refyn does not control provider retention or charges.
- **Credentials:** The user-entered API key is included in the provider authentication header. By default it is held in Chrome session storage, cleared on restart, reload or disable. Opt-in remembering stores the key locally in the Chrome profile without encryption. No key synchronization is used.
- **History:** Disabled by default. When enabled, the last 20 source/revised passages, mode and time stay in local storage. Clear from the history section or disable history in Settings. Removing the key also removes saved history.
- **Permissions:** activeTab and scripting allow user-invoked capture/replacement; contextMenus and sidePanel support writing interactions; storage saves preferences. Host grants are optional and provider-specific. The extension does not install a passive all-sites content script.
- **Sensitive content:** Password fields and detectable sensitive inputs are excluded. Detection is not exhaustive; users should not submit confidential, regulated or secret material without appropriate authorization.
- **Deletion:** Clear the key/history via Settings; remove the extension to remove remaining its local data. Revoke provider keys on the provider's dashboard when necessary.
- **Provider privacy:** Review the selected provider's terms and privacy settings before using Refyn. No real key is included with the extension.
This disclosure describes the current implementation; it is not a legal/compliance certification. Before public publication, provide a public privacy policy and review all provider and store requirements.
