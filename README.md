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

**Sandbox.** GlycoAtlas retrieves synthetic records from the protected SMART Health IT R4 sandbox. [launch.html](launch.html) sets the FHIR base URL to `https://launch.smarthealthit.org/v/r4/sim/…/fhir`. In [smart.js](smart.js), `smartRead()` sends authorized GET requests through `client.request()`.

**Requests and results.** Paths are relative to the FHIR base URL. `{id}` represents the selected patient’s FHIR ID. The directory examples omit field lists for readability. `_count` requests a page size.

| Resource | Example GET request | How GlycoAtlas uses the response |
| --- | --- | --- |
| Practitioner | `Practitioner/{practitionerId}` | `setupClinicianAccount()` retrieves the clinician’s name for the account menu when the practitioner ID and read permission are available. |
| Condition | `Condition?_count=100&code=http://snomed.info/sct%7C44054006`<br>`Condition?patient={id}&_count=250` | The first search defines the directory. The second supplies diagnoses, complications, comorbidities, and clinical status for **Clinical History**. |
| Patient | `Patient?_id={id1},{id2}&_count=100`<br>`Patient/{id}` | The search populates directory rows and filters. The individual read supplies demographics, MRN, phone, language, and address for the patient header. |
| Observation | `Observation?patient={id}&_count=250` | **Clinical Monitoring** displays HbA1c, glucose, blood pressure, kidney and lipid results, physical measurements, and smoking status. |
| Procedure | `Procedure?patient={id}&_count=250` | `latestPreventiveExam()` considers completed procedures and qualifying observations to find the latest recorded diabetic eye and foot exams. |
| Immunization | `Immunization?patient={id}&_count=250` | **Health & Preventive Monitoring** shows the latest completed influenza and pneumococcal vaccinations and their recorded dates. |
| MedicationRequest | `MedicationRequest?patient={id}&_count=250` | Displays orders, dosage instructions, dates, and status. `medGroup()` checks `reasonCode` or a `reasonReference` to a diabetes diagnosis for **Linked to Diabetes**. |
| CarePlan | `CarePlan?patient={id}&_count=250` | **Diabetes Management** identifies self-management plans by category and displays recorded activities and their statuses. |
| Goal | `Goal?patient={id}&_count=250` | `renderManagement()` matches the goal ID in each `CarePlan.goal[].reference` to `Goal.id` to display linked goals and statuses under the correct plan. |

**How the app matches records and displays results**

1. **Build the directory.** In [index.html](index.html), `loadPatients()` extracts patient IDs from `Condition.subject.reference` for SNOMED CT `44054006`, regardless of clinical status. It requests patients in batches of up to 30 IDs. If that search fails, `readPages()` retrieves patient pages and the app keeps only matching IDs.
2. **Open one patient.** Selecting **View** passes `Patient.id` to [patient.html](patient.html). After `start()` verifies the returned patient ID, `collect(type)` follows each search Bundle’s `next` link and removes duplicates by resource ID. It keeps only the requested resource type and checks that `patientRef()` returns the selected ID from `Immunization.patient.reference` or the other clinical resources’ `subject.reference`.
3. **Trace an HbA1c result.** For example, if the selected ID is `patient-001`, the app requests `GET Observation?patient=patient-001&_count=250` and checks for a reference to `Patient/patient-001`. In [patient.html](patient.html), `observationRecords()` reads LOINC codes, values, units, and effective dates. **Latest HbA1c** shows the newest eligible numeric percentage (LOINC `4548-4`) with a valid date and status of `final`, `amended`, or `corrected`.

[clinical.js](clinical.js) processes the retrieved records for laboratory comparisons, condition groups, preventive care, medication filters, and linked care goals.

## Requirement 3: SMART workflow and settings

| Setting | Implementation |
| --- | --- |
| Launch type | Provider Standalone Launch. The numeric simulation launch option is 2. A practitioner opens the app outside an EHR. No patient is preselected at authorization; the clinician selects a permitted patient from the directory. |
| FHIR server base URL (iss) | `launch.html` builds the protected R4 simulation base URL beginning `https://launch.smarthealthit.org/v/r4/sim/` and ending `/fhir`. The encoded configuration is a sandbox launch setting, not a secret. The SMART client discovers the server's authorization configuration, including its authorization and token endpoints. |
| Client ID | `my_web_app`, the public demo client identifier from the starter app. It identifies the app; it is not a password, client secret or access token. |
| Scopes | `openid fhirUser` request identity information. The app requests nine explicit user-level read scopes, listed below. These constrain requests to resources authorized for the logged-in user; the server may grant a narrower set. No create, update or delete scope is requested. |
| Redirect URI | `index.html` resolves to `https://khansan12.github.io/Smart-App/index.html`. The redirect URI must match the authorization server's allowed configuration; the teaching sandbox accepts this public demo client. |
| Starting authorization | `FHIR.oauth2.authorize({...})` in `launch.html` sends the browser to the authorization endpoint. |
| Completing authorization | `FHIR.oauth2.ready()` in `smart.js` handles the return, exchanges the authorization code for an access token when required, and initializes the client. The same tab can reuse the session on the patient dashboard. |

Requested scopes and purpose:

- `user/Practitioner.read` — authenticated clinician’s display name (matched to `fhirUser`).
- `user/Patient.read` — patient demographics and identity.
- `user/Condition.read` — diagnosis-based cohort and medical history.
- `user/Observation.read` — laboratory results and clinical measurements.
- `user/MedicationRequest.read` — medication orders.
- `user/Procedure.read` — recorded examinations.
- `user/Immunization.read` — vaccination records.
- `user/CarePlan.read` — diabetes self-management plans.
- `user/Goal.read` — recorded care goals.

`authorize()` starts the authorization-code flow with PKCE. After the practitioner approves the scopes, the authorization server returns a short-lived code to the redirect URI. `ready()` completes the code exchange via the token endpoint; the access token is then used by `client.request()` to authorize FHIR requests. The app rejects a missing clinician session and requests that are outside the authorized sandbox endpoint. The FHIR client library (fhirclient 3.0.1) handles OAuth protocol and token/session management.

References: [SMART App Launch](https://hl7.org/fhir/smart-app-launch/), [FHIR R4](https://hl7.org/fhir/R4/), [SMART JavaScript client](https://docs.smarthealthit.org/client-js/).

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

