# Data sources and licences

Every source civic-stack reads, what it holds, and the reuse terms it states. All rows were read on **2026-12-24** with an automated fetcher (no browser, no spoofed User-Agent). Quotes are verbatim and short. **VERIFIED** means the page or file was read on that date and the quote/fact comes from it; **NOT VERIFIED** gives the reason.

## Summary

| # | Source | Used by | Key fact | Status |
|---|---|---|---|---|
| 1a | RTI Act 2005 (amended), DoPT | RTI Saathi | 31 sections, 2 schedules; "As on the 18th November, 2025" | VERIFIED |
| 1b | India Code | RTI Saathi | Site is client-rendered; terms not readable | NOT VERIFIED |
| 2 | RTI Rules 2012 (CIC copy of the Gazette) | RTI Saathi | Rs 10 fee; Rs 2/page; BPL exempt | VERIFIED |
| 3a | rtionline.gov.in Policies | RTI Saathi | Free reuse without permission, source acknowledged, no framing | VERIFIED |
| 3b | rtionline.gov.in public authority list | RTI Saathi | "Total - 2932" | VERIFIED |
| 4 | Lok Sabha / sansad.in | MP Tracker | No reuse without permission | VERIFIED (sansad.in portal policy) |
| 5 | PIB | MedPrice | pib.gov.in HTTP 403; PIB Fact Check copy allows reuse without prior approval | NOT VERIFIED (pib.gov.in) |
| 5a | PIB Jan Aushadhi annexure PDF | MedPrice | 97 pages, 2,111 rows; checked weekly | VERIFIED |
| 6 | pmbi.co.in | MedPrice | Reuse only after permission by mail | VERIFIED |
| 7 | data.gov.in | MedPrice, RTI Saathi | HTTP 403 | NOT VERIFIED |
| 8 | CIC copyright policy | RTI Saathi | Reuse after permission by mail | VERIFIED |
| 9 | nppaindia.nic.in | MedPrice | DNS not found | NOT VERIFIED |
| 10 | tcpd.ashoka.edu.in | MP Tracker | No response in 30 s | NOT VERIFIED |
| 11 | qh.lokdhaba.ashoka.edu.in | MP Tracker | Connection refused | NOT VERIFIED |
| 12 | rajyasabha.nic.in | MP Tracker | No response in 30 s | NOT VERIFIED |
| 13 | tsic.telangana.gov.in | RTI Saathi (later) | DNS not found | NOT VERIFIED |

---

## 1a. RTI Act 2005, as amended (DoPT)

- **URL:** https://rti.dopt.gov.in/Writereaddata/RTI%20Act,%202005%20(Amended)-English%20Version.PDF (linked as "RTI Act 2005 (Amended)" from https://rti.dopt.gov.in/, which is where https://rti.gov.in/ redirects)
- **Date read:** 2026-12-24
- **File:** 25-page PDF, 347.1 KB, SHA-256 `8956eaba5db4079674bc16e50c14b210e8872c28e8a18f458f01a8fbcdde1479`. Text extracted with pypdf → `data/raw/rti-act-2005.txt` (SHA-256 `6556ed59c159c8aa3dce769bddfe2af0b1a63f0e515c40f96ccf264337fcb009`).
- **Contains:** "The Right to Information Act, 2005 (ACT NO. 22 OF 2005) [As on the 18th November, 2025]". Arrangement of sections lists **31 sections** in 6 chapters and **2 schedules** (THE FIRST SCHEDULE, THE SECOND SCHEDULE). List of amending acts:
  1. The Right to Information (Amendment) Act, 2019 (24 of 2019).
  2. The Jammu and Kashmir Reorganisation Act, 2019 (34 of 2019).
  3. The Digital Personal Data Protection Act, 2023 (22 of 2023).
- **Section 7(1), 30-day reply:** "…on receipt of a request under section 6 shall, as expeditiously as possible, and in any case within thirty days of the receipt of the request, either provide the information on payment of such fee as may be prescribed or reject the request for any of the reasons specified in sections 8 and 9"
- **Section 19(1), first appeal:** "…may within thirty days from the expiry of such period or from the receipt of such a decision prefer an appeal to such officer who is senior in rank to the Central Public Information Officer or State Public Information Officer as the case may be, in each public authority"
- **Licence / reuse quote:** rti.dopt.gov.in has no copyright or policy page linked; its footer reads "© Copyright 2024 All Rights Reserved". The Act itself is the text of a statute.
- **Status:** **VERIFIED** (content). Reuse terms of rti.dopt.gov.in: only the footer line above. dopt.gov.in itself (incl. https://dopt.gov.in/rtigov/webactrti.htm and https://dopt.gov.in/acts/rti-rules-2012-0) returned an empty page to the fetcher — NOT VERIFIED.
- **Note:** the same page links "RTI Rules (English)" to http://documents.doptcirculars.nic.in/D2/D02rti/RTI_Rules_2019.pdf (SHA-256 `0b1d7dc9745f1baf98fee83f5eb637e1705d23b9e67158396ae43f85e0fc4ae5`). That file is G.S.R. 810(E) of 24 October 2019, the rules on the term of office and salaries of Information Commissioners. It does **not** set application fees.

## 1b. India Code

- **URL:** https://www.indiacode.nic.in → 301 to https://indiacode.gov.in/. Copyright policy at https://indiacode.gov.in/info/copyright-policy (found by web search). Old act PDF links such as https://www.indiacode.nic.in/bitstream/123456789/2065/1/aa2005.pdf now 301 to the home page.
- **Date read:** 2026-12-24
- **Contains:** the official consolidated central acts.
- **Licence / reuse quote:** none — every indiacode.gov.in page (home, search, act item page, copyright policy) returned only the title "India Code"; the site renders in the browser.
- **Status:** **NOT VERIFIED** — page body not served to a non-browser fetcher. Search-result snippets suggest the copyright policy restricts reuse to personal, non-commercial use with attribution; this must be read in a browser before any reliance on India Code. Until then the Act text comes from DoPT (1a).

## 2. RTI Rules, 2012 (fee rules)

- **URL:** https://cic.gov.in/sites/default/files/RTI/RTIRules2012.pdf (linked from https://cic.gov.in/node/80, "Notification - The Right to Information Rules, 2012")
- **Date read:** 2026-12-24
- **File:** 3-page scan of the Gazette of India (Extraordinary, Part II Sec. 3(i)) with an OCR text layer, 131.5 KB, SHA-256 `8d73989088febe131299d4b9a2f17b83002a576fab15084882c8f30d3424bc20`. Notification dated "New Delhi, the 31st July, 2012"; supersedes the 2005 appeal-procedure and fee rules. (The OCR reads the G.S.R. number as "603(E)"; not confirmed against the image.)
- **Rule 3, application fee:** "An application under sub-section (1) of Section 6 of the Act shall be accompanied by a fee of rupees ten and shall ordinarily not contain more than five hundred words…"
- **Rule 4, copies:** "(a) rupees two for each page in A-3 or smaller size paper;" Also: inspection free for the first hour, then "a fee of rupees 5 for each subsequent hour or fraction thereof".
- **Rule 5, BPL exemption:** "No fee under rule 3 and rule 4 shall be charged from any person who, is below poverty line provided a copy of the certificate issued by the appropriate Government in this regard is submitted alongwith the application."
- **Licence / reuse quote:** see CIC copyright policy (row 8). The text is a Gazette notification.
- **Status:** **VERIFIED** (from the Gazette scan's text layer). Whether the 2012 Rules have been amended since was not checked.

## 3a. rtionline.gov.in — Policies

- **URL:** https://rtionline.gov.in/Policies.php
- **Date read:** 2026-12-24
- **Contains:** website policies of the RTI Online portal.
- **Licence / reuse quote:** "Material featured on this site may be reproduced free of charge in any format or media without requiring specific permission." Hyperlinking policy: "Also, we do not permit our pages to be loaded into frames on your site."
- Conditions (same paragraph, quoted in fragments): reproduced accurately, "not being used in a derogatory manner or in a misleading context"; "the source must be prominently acknowledged"; third-party copyright material is excluded.
- **Status:** **VERIFIED**

## 3b. rtionline.gov.in — list of public authorities

- **URL:** https://rtionline.gov.in/request/allpa.php
- **Date read:** 2026-12-24
- **Contains:** heading "List of Public Authorities available in the Portal (Total - 2932)". (PLAN.md said 2,930 from 2026-12-23.)
- **Parsed (2026-12-24, #9):** the page has 3,130 table rows; 207 authorities appear twice (as a heading and again under their ministry), leaving **2,923 distinct authorities, 9 fewer than the stated 2,932**. The 9 are not on the page. Stored in `data/public-authorities.json` with the HTML's SHA-256.
- **Licence / reuse quote:** as 3a.
- **Status:** **VERIFIED**

## 4. Lok Sabha / sansad.in

- **URL:** https://sansad.in/ls/privacyPolicy (Copyright Policy section). Also checked https://sansad.in/ls/questions/questions-and-answers and https://sansad.in/ls/siteMap: no reuse note and no copyright link on either.
- **Date read:** 2026-12-24
- **Contains:** Digital Sansad portal policies.
- **Licence / reuse quote:** "Contents of this portal may not be reproduced partially or fully, without due permission from the Parliament of India and National Informatics Centre. If referred to as a part of another website, the source must be appropriately acknowledged."
- **Status:** **VERIFIED** for the sansad.in portal. https://elibrary.sansad.in/copyright-policy returned only its title — NOT VERIFIED.

## 5. PIB (Press Information Bureau)

- **URL:** https://pib.gov.in/, https://pib.gov.in/WebsitePolicies.aspx, https://www.pib.gov.in/content/102_2_Copyright-Policy.aspx?reg=3&lang=1 — all **HTTP 403**.
- **Related, read:** https://factcheck.pib.gov.in/Documents/CopyrightPolicy.pdf (PIB Fact Check site, PDF created 2024-11-05): "Material featured on this website may be reproduced free of charge and there is no need for any prior approval for using the content. The permission to reproduce this material shall not extend to any third -party material."
- **Date read:** 2026-12-24
- **Status:** **NOT VERIFIED** for pib.gov.in (HTTP 403). The quote above is VERIFIED only for factcheck.pib.gov.in; a web search shows the same wording on pib.gov.in, but that page was not read.

## 5a. PIB Jan Aushadhi annexure PDF

- **URL:** https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/feb/doc202626781701.pdf
- **Date read:** 2026-12-25 (HTTP 200, 1,670,737 bytes, from static.pib.gov.in; pib.gov.in itself returns 403, row 5)
- **File:** "The list of 2110 generic medicines under PMBJP till 31.12.2025", 97 pages, SHA-256 `f54a140d9dc82880dcbb7672c18942417e8c9fe904376c742b6319665cdf9a08`, the same as `data/jan-aushadhi.json` meta (2,111 rows).
- **Weekly check:** `.github/workflows/source-check.yml` downloads this URL (taken from `data/jan-aushadhi.json` meta.source_url) every Monday and compares SHA-256, pages and rows. On a change, or if the file can't be read, it opens or updates an issue labelled `data`.
- **Status:** **VERIFIED**

## 6. pmbi.co.in (PMBI / Jan Aushadhi)

- **URL:** https://www.pmbi.co.in/copyright.aspx
- **Date read:** 2026-12-24
- **Contains:** copyright policy of pmbi.co.in, the source of the Product & MRP list.
- **Licence / reuse quote:** "Material featured on this Portal may be reproduced free of charge after taking proper permission by sending a mail to us."
- **Status:** **VERIFIED**. Prices stay hidden until permission is granted.

## 7. data.gov.in (GODL)

- **URLs tried:** https://www.data.gov.in/, https://www.data.gov.in/search?title=jan%20aushadhi, https://www.data.gov.in/resource/ceiling-prices-fixed-540-formulations-national-pharmaceutical-pricing-authority — all **HTTP 403** to the fetcher.
- **Date read:** 2026-12-24
- **Candidates from web search (not opened):**
  - https://www.data.gov.in/resource/stateut-wise-number-jan-aushadhi-kendras-under-pradhan-mantri-bhartiya-janaushadhi — Jan Aushadhi Kendras by State/UT as on 31-12-2024 (counts, not a medicine list)
  - https://www.data.gov.in/resource/ceiling-prices-fixed-540-formulations-national-pharmaceutical-pricing-authority — NPPA ceiling prices of 540 formulations, 2016
  - No dataset listing RTI public authorities was found.
- **Licence / reuse quote:** none read.
- **Status:** **NOT VERIFIED** — HTTP 403. Licence (GODL) not confirmed for any dataset.

## 8. Central Information Commission

- **URL:** https://cic.gov.in/copy-right-policy
- **Date read:** 2026-12-24
- **Licence / reuse quote:** "Material featured on this website may be reproduced free of charge after taking proper permission by sending a mail to us. However, the material has to be reproduced accurately and not to be used in a derogatory manner or in a misleading context."
- **Status:** **VERIFIED**. Applies to CIC's website material; the RTI Rules 2012 themselves are a Gazette notification.

## 9–13. Unreachable sites (one attempt each)

| Site | Result on 2026-12-24 | Status |
|---|---|---|
| https://nppaindia.nic.in/ | `getaddrinfo ENOTFOUND` (DNS) | NOT VERIFIED |
| https://tcpd.ashoka.edu.in/ | no data for 30 s | NOT VERIFIED |
| https://qh.lokdhaba.ashoka.edu.in/ | `connect ECONNREFUSED 52.66.89.253:443` | NOT VERIFIED |
| https://rajyasabha.nic.in/ | no data for 30 s | NOT VERIFIED |
| https://tsic.telangana.gov.in/ | `getaddrinfo ENOTFOUND` (DNS) | NOT VERIFIED |
