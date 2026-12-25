# GlycoAtlas

GlycoAtlas is a clinician-facing, read-only SMART on FHIR R4 application for diabetes follow-up visits. Hosted on GitHub Pages, it uses a provider standalone launch to retrieve synthetic records from the SMART Health IT R4 sandbox. Each patient dashboard displays laboratory trends, clinical history, medication orders, and care plans.

- **App:** [Open GlycoAtlas](https://khansan12.github.io/Smart-App/health.html)
- **Repository:** [KhansaN12/Smart-App](https://github.com/KhansaN12/Smart-App)

## Launch instructions

| Item | Details |
| --- | --- |
| First URL to open | `https://khansan12.github.io/Smart-App/health.html` |
| Sandbox | SMART Health IT R4 (`launch.smarthealthit.org`) |
| Launch mode | Provider standalone (sandbox launch type `2`) |
| Settings to enter | None. `launch.html` supplies the sandbox configuration. No separate launcher setup or registration is needed. |

Steps: 

   1. Open `https://khansan12.github.io/Smart-App/health.html` in your browser. On the **Clinician Sign-In** page, confirm that **Health Check** shows **Hosting
      Operational**, then select **Sign In**. The app checks access to FHIR data after sign-in.
   2. On **Practitioner Login**, choose any demo practitioner, leave the prefilled password unchanged, and select **Login**. 
   3. On **Authorize App Launch**, review the requested read-only permissions and select **Approve**.
   4. **Confirm a successful launch.** The browser returns to `index.html`. The **Diabetes Patient Directory** should display **Demographics** filters and a populated
      **Patients** table.
   5. **Find a patient.** Type `Klocko` in **Name, Patient ID, or MRN**. The table filters as you type. Select **View** beside **Albertina Klocko**. If the record is
      unavailable, select **Clear All** and open another patient.
   6. **Review the patient dashboard.**
      - **Clinical Monitoring** — Compare **Latest HbA1c** with earlier results in the **Historical Trends** chart.
      - **Clinical History** — Review the recorded diabetes diagnosis, complications, and other conditions.
      - **Diabetes Management** — Review available care plans and goals, then check **Medication Orders** for prescriptions linked to diabetes.
   7. Select **Back to Patient Directory** to return to the filtered results. When finished, open the clinician menu in the upper-right corner and select **Sign Out** to
      return to the sign-in page.

## Requirement 1: Working app and clear purpose

**Intended user.** GlycoAtlas helps clinicians prepare for diabetes follow-up visits by providing a longitudinal view of glycemic control (HbA1c) and cardiovascular risk factors (blood pressure and LDL cholesterol).

**Problem.** A single HbA1c result cannot show whether glycemic control is improving, stable, or worsening. Clinicians review trends alongside documented complications and medication orders to decide which diabetes care goals to revisit with the patient.

**What clinicians can do**

- **Diabetes Patient Directory** — Search by name, patient ID, or medical record number (MRN). Filter by age, gender, or vital status.
- **Clinical Monitoring** — Under **Historical Trends**, use the dropdown to switch the first chart from HbA1c to another available measurement, such as blood glucose, BMI, or creatinine. Blood pressure and LDL cholesterol remain visible in separate charts. Compare the latest and previous kidney function and lipid results side by side.
  - **Health & Preventive Monitoring** — Review weight, height, BMI, and smoking status. Check for documented diabetic eye and foot exams and influenza and pneumococcal vaccinations.
- **Clinical History** — Filter conditions by category and clinical status to distinguish diabetes complications from comorbidities and other diagnoses.
- **Diabetes Management** — Review self-management plans, activities, and linked goals. Filter **Medication Orders** by status or select **Linked to Diabetes**.

**What I added beyond the starter app**

The [starter app](https://github.com/samoanGuy7/Smart-App) lets patients view and share their own International Patient Summary. I switched to a provider standalone launch with read-only `user/` scopes and built a directory from accessible `Condition` records coded with SNOMED CT `44054006`, regardless of clinical status.

I built the three-tab dashboard to chart `Observation` results by date and flag orders linked to diabetes through `MedicationRequest.reasonCode` or `MedicationRequest.reasonReference`. **Back to Patient Directory** restores the search, filters, and page so clinicians can review another patient without repeating the search.

## Requirement 2: FHIR data retrieval and use

GlycoAtlas retrieves synthetic records from the protected **SMART Health IT R4 sandbox**. [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L28) builds this FHIR base URL.

```text
https://launch.smarthealthit.org/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir
```

### FHIR resources and GET requests

Each path is relative to the FHIR base URL. [`smartRead()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L79) sends authorized GET requests through `client.request()`. The app requests JSON with `_format=json`, specifies a page size with `_count`, and selects directory fields with `_elements`.

- `{id}` is the selected patient’s FHIR logical ID (`Patient.id`).
- `{encodedPatientIds}` is a URL-encoded list of up to 30 distinct patient IDs from matching conditions.
- `{practitionerId}` identifies the signed-in clinician in the SMART session.

<table>
<thead>
<tr><th align="left">Resource</th><th align="left" width="47%">Requests (all GET)</th><th align="left">How GlycoAtlas uses the response</th></tr>
</thead>
<tbody>
<tr>
<td>Practitioner</td>
<td><code>Practitioner/{practitionerId}?_format=json</code></td>
<td>Displays the signed-in clinician’s name when the practitioner ID and read permission are available.</td>
</tr>
<tr>
<td>Condition</td>
<td><code>Condition?_count=100&amp;_elements=subject%2Ccode</code><br><code>&amp;code=http%3A%2F%2Fsnomed.info%2Fsct%7C44054006</code><br><code>&amp;_format=json</code><br><br><code>Condition?patient={id}&amp;_count=250&amp;_format=json</code></td>
<td>The first search defines the directory. The second supplies diagnoses, complications, comorbidities, and clinical status.</td>
</tr>
<tr>
<td>Patient</td>
<td><code>Patient?_id={encodedPatientIds}&amp;_count=100</code><br><code>&amp;_elements=id%2Cname%2Cidentifier%2Cgender%2C</code><br><code>birthDate%2CdeceasedBoolean%2CdeceasedDateTime</code><br><code>&amp;_format=json</code></td>
<td>Populates patient directory rows and demographic filters.</td>
</tr>
<tr>
<td>Observation</td>
<td><code>Observation?patient={id}&amp;_count=250&amp;_format=json</code></td>
<td>Displays glycemic trends, blood pressure, kidney and lipid results, physical measurements, and smoking status.</td>
</tr>
<tr>
<td>Procedure</td>
<td><code>Procedure?patient={id}&amp;_count=250&amp;_format=json</code></td>
<td>Checks completed procedures and qualifying observations for the latest recorded diabetic eye and foot exams.</td>
</tr>
<tr>
<td>Immunization</td>
<td><code>Immunization?patient={id}&amp;_count=250&amp;_format=json</code></td>
<td>Shows the latest completed influenza and pneumococcal vaccinations and their recorded dates.</td>
</tr>
<tr>
<td>MedicationRequest</td>
<td><code>MedicationRequest?patient={id}&amp;_count=250&amp;_format=json</code></td>
<td>Displays medication orders, dosage instructions, authored dates, status, and documented links to diabetes.</td>
</tr>
<tr>
<td>CarePlan</td>
<td><code>CarePlan?patient={id}&amp;_count=250&amp;_format=json</code></td>
<td>Identifies diabetes self-management plans by category and displays recorded activities and their statuses.</td>
</tr>
<tr>
<td>Goal</td>
<td><code>Goal?patient={id}&amp;_count=250&amp;_format=json</code></td>
<td>Displays linked goals and their lifecycle and achievement statuses under the corresponding care plan.</td>
</tr>
</tbody>
</table>

### How the resources relate

**Patient directory.** [`loadPatients()`](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L157) searches `Condition` for SNOMED CT `44054006` (type 2 diabetes mellitus) regardless of clinical status. It extracts the patient ID from each `Condition.subject.reference` and retrieves matching `Patient` records by ID. Each patient appears once, even when several diagnoses match. If an ID search fails or misses records, the app scans patient pages and keeps only matching IDs. [`filtered()`](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L195) applies the demographic filters in the browser.

**Patient dashboard.** Selecting **View** passes `Patient.id` to [`start()`](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L522), which verifies the response to `Patient/{id}` and starts seven searches in parallel. Each search uses `patient={id}`. [`collect()`](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L171) follows each Bundle’s `next` link and keeps only resources of the requested type that reference the selected patient. It checks `Immunization.patient.reference` for vaccinations and `subject.reference` for the other six types, then removes duplicate IDs within each type.

**Clinical History and Diabetes Management.** [`conditionGroup()`](https://github.com/KhansaN12/Smart-App/blob/main/clinical.js#L180) groups diagnoses and complications. [`medGroup()`](https://github.com/KhansaN12/Smart-App/blob/main/clinical.js#L203) links orders to diabetes through a coded reason (`MedicationRequest.reasonCode`) or a reference to a diabetes diagnosis (`reasonReference`). [`renderManagement()`](https://github.com/KhansaN12/Smart-App/blob/main/clinical.js#L217) matches the ID in each `CarePlan.goal[].reference` to `Goal.id` so goals appear under the correct plan.

## Requirement 3: SMART workflow and settings

GlycoAtlas uses the [SMART JavaScript client](https://docs.smarthealthit.org/client-js/) ([`fhirclient` 3.0.1](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L8)) for the OAuth 2.0 authorization code flow with Proof Key for Code Exchange (PKCE). The SMART Health IT R4 sandbox handles practitioner sign-in and approval. The library handles the redirects, code exchange, and authorized FHIR requests.

**FHIR base URL (`iss`)**

`https://launch.smarthealthit.org/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir`

| Component | How GlycoAtlas implements it |
| --- | --- |
| Launch type | **Provider standalone** (sandbox option `2`). The clinician opens [health.html](https://github.com/KhansaN12/Smart-App/blob/main/health.html#L12) outside an EHR and selects **Sign In**. The app supplies the server URL and requests no `launch/patient` context. The clinician selects a patient from the directory after sign-in. |
| FHIR server base URL (`iss`) | [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L28) encodes `launchOptions` to build `sandboxIss` and passes it as `iss`. The library reads `{iss}/.well-known/smart-configuration` to discover the authorization and token endpoints. |
| Client ID | `my_web_app` identifies GlycoAtlas to the authorization server. A client secret authenticates a confidential client. GlycoAtlas is a browser-based public client and uses PKCE without a client secret. The access token temporarily authorizes FHIR requests within the granted permissions. |
| Scopes | [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L38) requests two identity scopes and nine read-only resource scopes. Each `user/Resource.read` scope requests permission to read and search that resource across patients accessible to the signed-in clinician. The authorization server may grant fewer scopes than requested. |
| Redirect URI | The library resolves the [configured redirect](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L53) (`index.html`) to `https://khansan12.github.io/Smart-App/index.html`. For a registered client, this URL must match the registered redirect URI so the authorization code reaches the intended app. |
| Starting authorization | [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L34) calls `FHIR.oauth2.authorize()` with `clientId`, `scope`, `redirectUri`, and `iss` to redirect the browser to the sandbox authorization endpoint. |
| Completing authorization | In [index.html](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L237), `startDirectory()` calls `requireSmart()` in [smart.js](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L51). This function calls `FHIR.oauth2.ready()` to complete the code exchange or restore an existing session. |

### Requested scopes

- `openid` requests an OpenID Connect ID token. `fhirUser` requests the signed-in clinician’s FHIR reference in that token.
- `user/Practitioner.read` — Clinician name for the account menu.
- `user/Patient.read` — Directory demographics and the patient header.
- `user/Condition.read` — Diabetes cohort selection and clinical history.
- `user/Observation.read` — Laboratory results, vital signs, and trends.
- `user/Procedure.read` — Recorded eye and foot examinations.
- `user/Immunization.read` — Influenza and pneumococcal vaccination records.
- `user/MedicationRequest.read` — Medication orders and their documented reasons.
- `user/CarePlan.read` — Diabetes self-management plans and activities.
- `user/Goal.read` — Goals linked to those plans.

### From sign-in to the patient dashboard

1. **Start sign-in.** When the clinician selects **Sign In**, `authorize()` saves a random `state` and a PKCE `code_verifier` in the browser session. It sends `state` and an S256 `code_challenge` derived from the verifier to the authorization server.
2. **Approve access.** The clinician chooses a demo practitioner, selects **Login**, and reviews the requested permissions. After **Approve**, the server redirects the browser to `index.html` with a one-time authorization `code` and the original `state`.
3. **Exchange the code.** `ready()` uses `state` to find the saved sign-in session. It sends the code and verifier to the token endpoint. The server checks the verifier against the challenge and returns an access token. The library saves the token response and returns an authorized FHIR client.
4. **Load the directory.** [`requireSmart()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L52) checks for an access token, `Patient` read access, and the expected sandbox URL. [`loadPatients()`](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L165) searches `Condition` for diabetes diagnoses and retrieves matching `Patient` records. For each GET, [`smartRead()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L79) calls `client.request()`, which adds the `Authorization: Bearer {access_token}` header.
5. **Open a patient.** Selecting [**View**](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L230) passes `Patient.id` to [patient.html](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L522). The dashboard reuses the authorized session in the same tab to retrieve that patient’s records.

## Requirement 4: Accurate and understandable information

- **Reviewing results.** Clinicians can compare **Latest** and **Previous** kidney and lipid results with the same LOINC code and unit. **Recorded Measurements** lists each result, measurement date, and status. Numeric results display up to two decimal places.
- **Missing information.** **Not Recorded** for a diabetic eye exam means the app found no qualifying record. The exam may still have taken place.
- **Loading and errors.** **Latest HbA1c** shows **Loading…** during retrieval, **Not Recorded** if no eligible result is returned, and **Unavailable** if the observation request fails.
- **Filtered results.** If a condition filter excludes every row, **Recorded Conditions** shows “No matching records returned.” Clinicians can use **Previous** and **Next** to review up to 20 records per page.
- **Chart limits.** Trends use dated numeric results with supported codes, recorded units, and a status of `final`, `amended`, or `corrected`. Shading marks diagnostic thresholds for HbA1c (≥6.5%) and explicitly coded fasting plasma glucose (≥126 mg/dL). It neither establishes a diagnosis nor defines an individual treatment goal.
- **Record limitations.** Synthetic sandbox records may be incomplete or outdated. A prescription listed under **Medication Orders** does not confirm that the patient takes the medication.

## Requirement 5: Responsible development

- **Synthetic data:** Only the SMART Health IT R4 educational sandbox is supported. The app is not intended for real patient care.
- **Secret protection:** The public demo client ID and redirect URI are not secrets. OAuth credentials and tokens are not hard-coded, committed, displayed in the UI, logged, or included in submitted materials. The SDK manages session state in browser session storage; requests use the authorized sandbox. Use the account menu to sign out when finished; close the browser tab to end the tab session. Do not show browser developer tools or OAuth callback URLs containing token or code parameters in the recording.
- **Permissions:** Read-only scopes; no writing to FHIR and no forwarding clinical data to external services. Server authorization remains authoritative.
- **Limitations:** Exact-code cohort rather than complete diabetes registry; the availability and quality of synthetic data vary; the interface does not calculate diagnoses, individualized goals, medication adherence or clinical recommendations. Optional primary care references can be displayed when the source includes a name or the necessary read permission is available. Production use would require a registered client, additional security, privacy, accessibility and clinical safety validation.

## Requirement 6: Not applicable

GlycoAtlas is clinician-facing and does not include a patient-facing IPS, SMART Health Link or QR sharing workflow.

## Source structure

| File | Purpose |
| --- | --- |
| `launch.html` | Clinician SMART configuration and authorization |
| `index.html` | Authenticated diabetes directory and filters |
| `patient.html` | Selected patient dashboard and clinical data retrieval |
| `smart.js` | Shared SMART session validation and FHIR request wrapper |
| `clinical.js` | Clinical data processing, monitoring, care plans and goals |
| `ui.js` | Shared interface icons |
| `design.css` | Visual design and responsive layout |
| `health.html` and `.nojekyll` | Clinician sign-in landing, static hosting check and GitHub Pages configuration |

