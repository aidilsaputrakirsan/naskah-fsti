# Naskah FSTI Distribution

Downstream distribution for Naskah FSTI ITK (Fakultas Sains dan Teknologi
Informasi, Institut Teknologi Kalimantan). Product identity, Indonesian
landing/Help content, and faculty-specific configuration live here so the
Community distribution stays neutral.

- Do not add secrets, private hosts, or personal data.
- The native LaTeX worker is not available on the FSTI server, so
  `document_processing.allowed_operations` stays empty; LaTeX projects use the
  browser preview only.
- Help topics provide `en`, `zh-CN`, and `id` sources; Indonesian is the default
  UI language.
