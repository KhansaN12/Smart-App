# GlycoAtlas
**Glycemic Trends, Clinical History, and Medication Review**

GlycoAtlas is a read-only clinician-facing SMART on FHIR R4 educational application for reviewing the recorded health information of patients with diabetes in the SMART Health IT synthetic teaching sandbox. It is a Break the Code Fall 2026 credential project, not a clinical production system.

## Launch instructions

1. Open the [GlycoAtlas sign-in and health check page](https://khansan12.github.io/Smart-App/health.html) and select **Sign In**. The [application home](https://khansan12.github.io/Smart-App/) also redirects to this page when there is no active SMART session.
2. The app directs the browser to the SMART Health IT R4 sandbox using **Provider Standalone Launch**. No manual server or app registration is required for the teaching sandbox.
3. Select a fictional practitioner on the sandbox login page. This sandbox uses demonstration login credentials; do not use a real password.
4. Click Login and review the requested read-only permissions. Approve the launch.
5. After authorization, the browser returns to `index.html`. The directory retrieves the diabetes cohort; select a patient with **View** to open the clinical dashboard. Return using **Back to Patient Directory**.
6. Use the clinician account menu in the top-right corner to **Sign Out** and return to the sign-in page. Signing out clears the app’s local SMART session in the current tab and directory filters; it does not claim to revoke the server-side token. Signing in again starts a new authorization flow.

The **Health Check** on the landing page confirms static hosting only; SMART authentication and FHIR retrieval are checked after sign-in.

## Requirement 1: Working app and clear purpose

**Intended user:** Clinicians reviewing synthetic patients with recorded diabetes.

**Purpose:** GlycoAtlas helps clinicians review a patient's diabetes-related information by bringing longitudinal laboratory results, clinical history, medication orders, monitoring, and care plans into a single dashboard.

The starter app displayed a patient-facing summary with a sharing link. GlycoAtlas changes the launch to clinician standalone and introduces a diagnosis-based directory with demographic filters, a separate patient dashboard, longitudinal charts and a structured clinical review. It does not generate sharing links or provide decision-making recommendations.

## Requirement 2: FHIR data retrieval and use

The app connects to the protected SMART Health IT R4 sandbox. Requests are made through the authorized SMART JavaScript client, not the open FHIR endpoint. Only read/search operations are used.

| Resource | Example search or read (relative to the authorized FHIR base URL) | Use in the app |
| --- | --- | --- |
| Patient | `Patient?_count=100&_elements=id,name,identifier,gender,birthDate,deceasedBoolean,deceasedDateTime`; `Patient/{id}` | Directory, demographics and selected patient identity |
| Condition | `Condition?code=http://snomed.info/sct\|44054006`; `Condition?patient={id}` | Recorded diagnosis cohort; diagnoses, complications and clinical history |
| Observation | `Observation?patient={id}` | Laboratory results, blood pressure, physical measurements and smoking status |
| MedicationRequest | `MedicationRequest?patient={id}` | Recorded medication orders, dosage instructions and status |
| Procedure | `Procedure?patient={id}` | Recorded preventive examinations |
| Immunization | `Immunization?patient={id}` | Recorded vaccination history |
| CarePlan | `CarePlan?patient={id}` | Recorded diabetes self-management plans |
| Goal | `Goal?patient={id}` | Care plan-linked goals and recorded statuses |

The directory joins the `Condition.subject.reference` (Patient/id) to Patient.id. The current cohort is limited to the recorded exact SNOMED CT code 44054006 regardless of clinical status; it is not an exhaustive registry of all diabetes types or active diagnoses. Each dashboard request uses the selected patient ID and validates returned patient references. Bundle pagination is followed, and duplicate resource IDs are suppressed. The app does not infer a new diagnosis from laboratory values.

In `index.html`, `loadPatients()` reads patient and condition search Bundles and joins these records. In `patient.html`, `collect(type)` retrieves patient-specific resources; `observationRecords()` parses actual Observation quantities, dates, status, LOINC codes and units. `clinical.js` presents selected monitoring results, conditions, care plans, goals, and preventive care. `smart.js` provides the shared authorization-aware request function.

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

