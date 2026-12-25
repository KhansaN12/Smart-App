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

GlycoAtlas uses the [SMART JavaScript client](https://docs.smarthealthit.org/client-js/) (`fhirclient` 3.0.1), loaded from jsDelivr in [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L8). The library handles OAuth 2.0 and OpenID Connect. GlycoAtlas checks the resulting session before requesting FHIR data.

| Component | How GlycoAtlas implements it |
| --- | --- |
| Launch type | **Provider standalone** (sandbox option `2`). The clinician opens [health.html](https://github.com/KhansaN12/Smart-App/blob/main/health.html#L12) outside an EHR and selects **Sign In**. The app supplies the server URL and requests no `launch/patient` context. The clinician selects a patient from the directory after sign-in. |
| FHIR server base URL (`iss`) | [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L28) encodes `launchOptions` to build `sandboxIss`, the protected SMART Health IT R4 URL shown in [Requirement 2](#requirement-2-fhir-data-retrieval-and-use). The library checks `{iss}/.well-known/smart-configuration` to discover the authorization and token endpoints. |
| Client ID | `my_web_app` identifies GlycoAtlas to the authorization server. A client secret authenticates a confidential client. GlycoAtlas is a browser-based public client and uses PKCE without a client secret. The access token temporarily authorizes FHIR requests within the granted permissions. |
| Scopes | [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L38) requests two identity scopes and nine read-only resource scopes. Each `user/Resource.read` scope requests permission to read and search that resource across patients accessible to the signed-in clinician. The authorization server may grant fewer scopes than requested. |
| Redirect URI | `index.html` resolves to `https://khansan12.github.io/Smart-App/index.html`. A registered client’s redirect URI must match the allowed URL so the authorization code reaches the intended app. |
| Starting authorization | [launch.html](https://github.com/KhansaN12/Smart-App/blob/main/launch.html#L34) calls `FHIR.oauth2.authorize()` with `clientId`, `scope`, `redirectUri`, and `iss`. The library saves a random `state` and a PKCE verifier in the browser session. It redirects the browser to the authorization server with the state and an S256 challenge derived from the verifier. |
| Completing authorization | After **Practitioner Login** and **Approve**, the sandbox redirects to `index.html` with `code` and `state`. In [index.html](https://github.com/KhansaN12/Smart-App/blob/main/index.html#L237), `startDirectory()` calls `requireSmart()` in [smart.js](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L51). Its call to `FHIR.oauth2.ready()` uses the returned state to find the saved session, exchanges the code and verifier at the token endpoint, and returns an authorized client. |

### Requested scopes

- `openid` requests an ID token for the signed-in user. `fhirUser` requests the FHIR reference identifying that user.
- `user/Practitioner.read` retrieves the clinician’s display name for the account menu.
- `user/Patient.read` supplies directory demographics and the patient header.
- `user/Condition.read` identifies the diabetes cohort and supplies clinical history.
- `user/Observation.read` supplies laboratory results, vital signs, and trends.
- `user/Procedure.read` supplies recorded eye and foot examinations.
- `user/Immunization.read` supplies influenza and pneumococcal vaccination records.
- `user/MedicationRequest.read` supplies medication orders and their documented reasons.
- `user/CarePlan.read` supplies diabetes self-management plans and activities.
- `user/Goal.read` supplies goals linked to those plans.

### From authorization to FHIR data

Proof Key for Code Exchange (PKCE) ties the authorization code to the browser session that started sign-in. The server checks the verifier against the earlier challenge before issuing the access token.

[`requireSmart()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L52) checks for an access token, Patient read access, and the expected sandbox URL. [`smartRead()`](https://github.com/KhansaN12/Smart-App/blob/main/smart.js#L79) sends GET requests through `client.request()`, which adds the access token as a Bearer credential. The directory first searches for diabetes diagnoses. When the clinician selects **View**, [patient.html](https://github.com/KhansaN12/Smart-App/blob/main/patient.html#L522) reuses the session in the same tab to request that patient’s records.

## Requirement 4: Accurate and understandable information

The dashboard displays the recorded data, not simulated chart points or invented clinical values. It identifies measurements by code and unit, uses dated results and a time-scaled trend, and retains the source numerical values for plotting. Final/amended/corrected observations with appropriate dates and units support trend displays. Values are rounded for readability without changing the underlying data.

Missing data is labelled **Not Recorded** or **No matching records returned**; retrieval errors are shown separately as unavailable. Missing data does not establish the absence of a condition, medication, vaccination or exam. A medication order does not establish current use. Recorded goal and care plan statuses are displayed as recorded, not inferred.

HbA1c shading indicates the diagnostic threshold of 6.5%, not a personalized treatment target or a diagnosis. Glucose shading is limited to coded fasting plasma glucose in mg/dL. The sandbox can contain incomplete, old, inconsistent or physiologically unusual synthetic measurements: the app retains reported values rather than replacing them. Charts support clinical review only.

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

