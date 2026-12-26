# GlycoAtlas

GlycoAtlas is a read-only, provider-facing SMART on FHIR R4 app for diabetes follow-up visits. Its dashboard brings together laboratory trends, clinical history, medication orders, and care plans.

[Open GlycoAtlas](https://khansan12.github.io/Smart-App/health.html) · [GitHub repository](https://github.com/KhansaN12/Smart-App)

## Launch instructions

| Item | Details |
| --- | --- |
| First URL to open | `https://khansan12.github.io/Smart-App/health.html` |
| Sandbox | [SMART Health IT R4](https://launch.smarthealthit.org/) with synthetic records |
| Launch mode | Provider standalone (sandbox option `2`) |
| Settings to enter | None. `launch.html` supplies the configuration. No separate launcher setup or registration is required. |

1. Open [GlycoAtlas](https://khansan12.github.io/Smart-App/health.html). On the Clinician Sign-In page, confirm that Health Check shows *Hosting Operational*. Select **Sign In**.
2. On Practitioner Login, choose any demo practitioner, leave the prefilled password unchanged, and select **Login**. Never enter a real password.
3. On Authorize App Launch, review the requested permissions and select **Approve**.
4. The browser returns to `index.html`. A successful launch shows the Diabetes Patient Directory with Demographics filters and a populated Patients table.
5. Enter `Klocko` in **Name, Patient ID, or MRN**. Select **View** beside Albertina Klocko. If the record is unavailable, select **Clear All** and open another patient.
6. In Clinical Monitoring, compare Latest HbA1c with the chart under Historical Trends. Open Clinical History to review diagnoses. In Diabetes Management, select **Linked to Diabetes** under Medication Orders.
7. Select **Back to Patient Directory** to restore your search. Open the clinician menu in the upper-right corner and select **Sign Out**. The sign-in page shows “You have signed out.”

*Hosting Operational* confirms that GitHub Pages served the landing page. The app checks FHIR access after sign-in. If the directory fails to load, select **Retry Loading Cohort** or **Sign In Again**.

## Requirement 1: Working app and clear purpose

A single HbA1c result cannot show whether glycemic control has changed. Before a diabetes follow-up visit, clinicians can review trends alongside complications, medication orders, and care goals to decide what to discuss with the patient.

| View | What clinicians can do |
| --- | --- |
| Diabetes Patient Directory | Search by name, patient ID, or medical record number (MRN). Filter by age, gender, or vital status. |
| Clinical Monitoring | Plot HbA1c or another measurement alongside blood pressure and LDL cholesterol. Compare kidney and lipid results. Review weight, height, BMI, smoking status, eye and foot exams, and vaccinations. |
| Clinical History | Filter conditions by category or clinical status to distinguish diabetes diagnoses, complications, comorbidities, and other conditions. |
| Diabetes Management | Review self-management plans, activities, and linked goals. Filter medication orders by status or documented links to diabetes. |

**Changes from the starter app.** The [starter app](https://github.com/samoanGuy7/Smart-App) lets a patient view and share an International Patient Summary. I switched to clinician sign-in and built a searchable patient directory and a three-tab dashboard with trend charts, side-by-side laboratory comparisons, and medication filters. Returning to the directory restores the clinician’s filters and page.

## Requirement 2: FHIR data retrieval and use

GlycoAtlas reads synthetic records from the protected SMART Health IT R4 sandbox. [`smartRead()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L79) sends authorized GET requests through `client.request()`. The paths below are relative to the [FHIR base URL](#fhir-base-url). Wrapped lines within a request form one URL.

- `{id}` is the selected patient’s `Patient.id`. `{practitionerId}` identifies the practitioner being read.
- `{encodedPatientIds}` is a URL-encoded, comma-separated list of up to 30 distinct patient IDs.
- `_elements` selects fields, `_format=json` requests JSON, and `_count` requests a page size. The app follows the server’s `next` links to retrieve additional pages.

<table>
<thead>
<tr><th align="left">Resource</th><th align="left" width="47%">Requests (all GET)</th><th align="left">How GlycoAtlas uses the response</th></tr>
</thead>
<tbody>
<tr>
<td>Practitioner</td>
<td><code>Practitioner/{practitionerId}</code><br><code>?_format=json</code></td>
<td>Shows the signed-in practitioner’s name in the account menu when available. A separate read can resolve a primary care provider.</td>
</tr>
<tr>
<td>Condition</td>
<td><code>Condition?_count=100</code><br><code>&amp;_elements=subject%2Ccode</code><br><code>&amp;code=http%3A%2F%2Fsnomed.info</code><br><code>%2Fsct%7C44054006&amp;_format=json</code><br><br><code>Condition?patient={id}</code><br><code>&amp;_count=250&amp;_format=json</code></td>
<td>Finds patients for the directory, then retrieves the selected patient’s diagnoses, clinical status, and dates.</td>
</tr>
<tr>
<td>Patient</td>
<td><code>Patient?_id={encodedPatientIds}</code><br><code>&amp;_count=100</code><br><code>&amp;_elements=id%2Cname%2Cidentifier%2C</code><br><code>gender%2CbirthDate%2C</code><br><code>deceasedBoolean%2CdeceasedDateTime</code><br><code>&amp;_format=json</code></td>
<td>Supplies names, identifiers, birth dates, gender, and death information for directory rows and filters.</td>
</tr>
<tr>
<td>Observation</td>
<td><code>Observation?patient={id}</code><br><code>&amp;_count=250&amp;_format=json</code></td>
<td>Supplies lab results, vital signs, physical measurements, smoking status, and trends.</td>
</tr>
<tr>
<td>Procedure</td>
<td><code>Procedure?patient={id}</code><br><code>&amp;_count=250&amp;_format=json</code></td>
<td>Identifies the latest diabetic eye and foot exams using completed procedures and qualifying observations.</td>
</tr>
<tr>
<td>Immunization</td>
<td><code>Immunization?patient={id}</code><br><code>&amp;_count=250&amp;_format=json</code></td>
<td>Shows the latest completed influenza and pneumococcal vaccinations and available dates.</td>
</tr>
<tr>
<td>MedicationRequest</td>
<td><code>MedicationRequest?patient={id}</code><br><code>&amp;_count=250&amp;_format=json</code></td>
<td>Shows medication orders, dosage instructions, order dates, status, and documented links to diabetes.</td>
</tr>
<tr>
<td>CarePlan</td>
<td><code>CarePlan?patient={id}</code><br><code>&amp;_count=250&amp;_format=json</code></td>
<td>Selects diabetes self-management plans by category and shows recorded activities and their statuses.</td>
</tr>
<tr>
<td>Goal</td>
<td><code>Goal?patient={id}</code><br><code>&amp;_count=250&amp;_format=json</code></td>
<td>Displays linked goals and their lifecycle and achievement statuses when available.</td>
</tr>
</tbody>
</table>

### How the resources relate

1. **Build the directory.** [`loadPatients()`](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L157) searches `Condition` for SNOMED CT `44054006` (type 2 diabetes mellitus) regardless of clinical status. It extracts unique IDs from `Condition.subject.reference` and fetches patients in batches. If a batch fails or misses IDs, it scans patient pages and keeps only the matches. [`filtered()`](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L195) applies the demographic filters in the browser.
2. **Open one record.** [`openPatient()`](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L230) passes the selected ID to the dashboard. [`start()`](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L522) reads `Patient/{id}?_format=json`, verifies the resource type and ID, and fills the patient header. It starts seven clinical searches in parallel using `patient={id}`.
3. **Check each response.** [`collect()`](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L171) checks the resource type and patient reference in each search Bundle. It uses `Immunization.patient.reference` for vaccinations and `subject.reference` for the other six types. It removes duplicate resource IDs within each type.
4. **Display a measurement.** [`observationRecords()`](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L247) extracts supported LOINC codes, values, units, and effective dates. [`metric()`](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L266) selects the newest eligible percentage with LOINC `4548-4` for Latest HbA1c. In the sandbox test, the card showed **2.77%** for Albertina Klocko. Recorded Measurements showed the same value for `2021-03-21`. Sandbox data can change.
5. **Connect history and management.** [`conditionGroup()`](https://github.com/KhansaN12/Smart-App/blob/main/clinical.js#L180) groups conditions by code and description. [`medGroup()`](https://github.com/KhansaN12/Smart-App/blob/main/clinical.js#L203) checks `MedicationRequest.reasonCode` or a `reasonReference` to a diabetes diagnosis. [`renderManagement()`](https://github.com/KhansaN12/Smart-App/blob/main/clinical.js#L217) matches each `CarePlan.goal[].reference` to a `Goal.id`.

## Requirement 3: SMART workflow and settings

GlycoAtlas loads the SMART JavaScript client [`fhirclient` 3.0.1](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L8) for the OAuth 2.0 authorization code flow with Proof Key for Code Exchange (PKCE). The sandbox handles practitioner sign-in and approval.

### FHIR base URL

`https://launch.smarthealthit.org/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir`

### SMART configuration

| Component | GlycoAtlas configuration |
| --- | --- |
| Launch type | Provider standalone (sandbox option `2`). Selecting **Sign In** on [`health.html`](https://github.com/KhansaN12/Smart-App/blob/main/health.html#L12) opens `launch.html` outside an EHR. The app omits `launch/patient` because the clinician selects a patient after sign-in. |
| FHIR server (`iss`) | [`launch.html`](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L28) encodes `launchOptions` and passes the resulting `sandboxIss` as `iss`. The library reads `{iss}/.well-known/smart-configuration` to discover the authorization and token endpoints. |
| Client ID | `my_web_app` identifies GlycoAtlas to the sandbox authorization server. A client secret authenticates a confidential client. GlycoAtlas runs in the browser without a client secret. An access token grants temporary, scoped access to FHIR data. |
| Scopes | [`launch.html`](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L38) requests two identity scopes and nine resource scopes. Each `user/Resource.read` scope requests read and search access within the clinician’s permissions. The server may grant fewer scopes than requested. |
| Redirect URI | The library resolves [`redirectUri`](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L53) to `https://khansan12.github.io/Smart-App/index.html`. For a registered client, this must match the allowed redirect URI so the code reaches the intended application. |
| Starting authorization | [`launch.html`](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L34) calls `FHIR.oauth2.authorize()` with `clientId`, `scope`, `redirectUri`, and `iss`. The library redirects the browser to the sandbox authorization endpoint. |
| Completing authorization | In [`index.html`](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L237), `startDirectory()` calls [`requireSmart()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L44). Its call to [`FHIR.oauth2.ready()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L51) completes the code exchange or restores a saved session. |

### Requested scopes

`openid` requests an OpenID Connect ID token. `fhirUser` requests the clinician’s FHIR reference in that token.

| Read scope | Purpose |
| --- | --- |
| `user/Practitioner.read` | Signed-in clinician’s name and available primary care provider names |
| `user/Patient.read` | Directory demographics and patient header |
| `user/Condition.read` | Diabetes directory and clinical history |
| `user/Observation.read` | Laboratory results, vital signs, trends, and smoking status |
| `user/Procedure.read` | Eye and foot examinations |
| `user/Immunization.read` | Influenza and pneumococcal vaccinations |
| `user/MedicationRequest.read` | Medication orders and their documented reasons |
| `user/CarePlan.read` | Diabetes self-management plans and activities |
| `user/Goal.read` | Goals linked to each care plan |

### From sign-in to an authorized request

1. **Start sign-in.** `authorize()` saves a random `state` and a PKCE `code_verifier` in the browser session. It sends `state` and an S256 `code_challenge` derived from the verifier to the authorization server.
2. **Return to the app.** After practitioner login and approval, the server redirects the browser to `index.html` with a one-time `code` and the original `state`.
3. **Exchange the code.** `ready()` uses `state` to locate the saved session and sends the code and verifier to the token endpoint. The server checks the verifier against the challenge and issues an access token. The library saves the token response and returns an authorized client.
4. **Read FHIR data.** [`requireSmart()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L52) checks for an access token, patient read access, and the expected sandbox URL. For each FHIR GET, [`client.request()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L82) adds the `Authorization: Bearer {access_token}` header. The dashboard reuses this session in the same tab when the clinician opens a patient.

## Requirement 4: Accurate and understandable information

- The Recorded Measurements table lists each test, result, measurement date (`YYYY-MM-DD` when available), and status. The app rounds numeric results to at most two decimal places for display. Kidney and lipid comparisons pair results with the same LOINC code and unit.
- Latest HbA1c shows *Loading…* during retrieval, **Not Recorded** when no eligible result is returned, and **Unavailable** if the observation request fails. For a missing lab value, Recorded Measurements can display `Observation.dataAbsentReason`, a field described in the [US Core lab profile](#references).
- Recorded Conditions shows up to 20 rows per page. If a filter excludes all rows, the table displays “No matching records returned.” Clearing the filter restores the broader list.
- Charts use dated numeric results with supported codes, units, and a status of `final`, `amended`, or `corrected`. Shading marks the [American Diabetes Association diagnostic thresholds](#references) for HbA1c (≥6.5%) and explicitly coded fasting plasma glucose (≥126 mg/dL). It does not establish a diagnosis or set an individual treatment goal.
- Sandbox records can be incomplete. An eye exam marked *Not Recorded* may still have occurred. A medication order alone cannot confirm current use.

## Requirement 5: Responsible development

- **Synthetic data.** GlycoAtlas uses synthetic patient records from the SMART Health IT R4 sandbox for educational purposes only.
- **Secret protection.** The sandbox handles passwords. The public client has no client secret, and the GitHub source contains no embedded passwords or access tokens. `fhirclient` stores the token response in the tab’s `sessionStorage`. [Sign Out](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L25) clears the local session. The demo recording does not show passwords, authorization codes, or access tokens. To protect these values, keep the address bar and developer tools out of captures.
- **Limitations.** GlycoAtlas can read and search only the FHIR records the server authorizes for the clinician. It cannot create, update, delete, or export records. The directory requires SNOMED CT `44054006`, so it misses patients identified only by other diabetes codes.

## Requirement 6: Not applicable

GlycoAtlas is clinician-facing. It has no patient-facing International Patient Summary, SMART Health Link, or QR code sharing workflow.

## Project files

| File | Purpose |
| --- | --- |
| [`health.html`](health.html) | Clinician sign-in page and hosting check |
| [`launch.html`](launch.html) | Sandbox settings and SMART authorization |
| [`smart.js`](smart.js) | Session validation, authorized FHIR requests, account menu, and sign-out |
| [`index.html`](index.html) | OAuth redirect, patient directory, and demographic filters |
| [`patient.html`](patient.html) | Patient header, clinical searches, measurement processing, and charts |
| [`clinical.js`](clinical.js) | Laboratory comparisons, preventive care, condition groups, medication links, and care plans |
| [`ui.js`](ui.js) | Shared interface icons |
| [`design.css`](design.css) | Shared styles and responsive layout |
| [`.nojekyll`](.nojekyll) | Disables Jekyll processing on GitHub Pages |

## References

- **FHIR requests and lab results.** HL7 International. [FHIR R4 search](https://hl7.org/fhir/R4/search.html) and [US Core Laboratory Result Observation Profile, version 7.0.0](https://hl7.org/fhir/us/core/STU7/StructureDefinition-us-core-observation-lab.html).
- **Launch and authorization.** HL7 International. [SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html) and [SMART v1 scope syntax](https://hl7.org/fhir/smart-app-launch/1.0.0/scopes-and-launch-context/index.html). SMART Health IT. [JavaScript client documentation](https://docs.smarthealthit.org/client-js/).
- **Clinical codes.** SNOMED International. [Type 2 diabetes mellitus, 44054006](https://docs.snomed.org/implementation-guides/gps-implementation-guide/global-patient-set-content). Regenstrief Institute. [Hemoglobin A1c, LOINC 4548-4](https://loinc.org/4548-4/).
- **Chart thresholds.** American Diabetes Association. [Diabetes Diagnosis & Tests](https://diabetes.org/about-diabetes/diagnosis).
