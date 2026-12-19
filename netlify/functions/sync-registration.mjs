const registrationColumns = [
  'student_id',
  'created_at',
  'full_name',
  'guardian_name',
  'mobile_verified',
  'education_level',
  'category',
  'course_class_trade',
  'year_semester',
  'district',
  'mandal',
  'institution_name',
  'institution_type',
  'medium',
  'guardian_consent',
  'account_status',
  'photo_reference_id',
];

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  };
}

async function updateSyncStatus(profileId, status) {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return;
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(profileId)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ google_sheets_sync_status: status }),
    },
  );
  if (!response.ok) throw new Error(`Could not update sync status (${response.status}).`);
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') return jsonResponse(405, { message: 'Method not allowed.' });

  const token = (event.headers.authorization || event.headers.Authorization)?.replace(/^Bearer\s+/i, '');
  if (!token || token.length > 4096) return jsonResponse(401, { message: 'Sign in is required.' });

  const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_APPS_SCRIPT_URL, GOOGLE_APPS_SCRIPT_SHARED_SECRET } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return jsonResponse(503, { status: 'pending', message: 'Google Sheets connection pending: server configuration is incomplete.' });

  let userResponse;
  try {
    userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return jsonResponse(503, { status: 'pending', message: 'Sync service is temporarily unavailable.' });
  }
  if (!userResponse.ok) return jsonResponse(401, { message: 'Sign in is required.' });

  const user = await userResponse.json();
  if (!user.id) return jsonResponse(401, { message: 'Sign in is required.' });
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse(200, { status: 'pending', message: 'Google Sheets connection pending: server sync credentials are not configured.' });
  }
  if (!GOOGLE_APPS_SCRIPT_URL || !GOOGLE_APPS_SCRIPT_SHARED_SECRET) {
    return jsonResponse(200, { status: 'pending', message: 'Google Sheets connection pending.' });
  }
  let scriptUrl;
  try {
    scriptUrl = new URL(GOOGLE_APPS_SCRIPT_URL);
  } catch {
    return jsonResponse(200, { status: 'pending', message: 'Google Sheets connection pending: Apps Script URL is invalid.' });
  }
  if (scriptUrl.protocol !== 'https:' || scriptUrl.hostname !== 'script.google.com' || !scriptUrl.pathname.startsWith('/macros/s/')) {
    return jsonResponse(200, { status: 'pending', message: 'Google Sheets connection pending: Apps Script URL is invalid.' });
  }

  let profileResponse;
  try {
    profileResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=${registrationColumns.join(',')}`,
      {
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        },
        signal: AbortSignal.timeout(8000),
      },
    );
  } catch {
    return jsonResponse(503, { status: 'pending', message: 'Registration saved; Google Sheets sync will need a retry.' });
  }
  if (!profileResponse.ok) return jsonResponse(503, { status: 'pending', message: 'Registration saved; the profile could not be loaded for Sheets sync.' });
  const profiles = await profileResponse.json();
  const profile = profiles[0];
  if (!profile) return jsonResponse(404, { message: 'Student profile not found.' });

  const sheetRow = {
    Student_ID: profile.student_id,
    Created_At: profile.created_at,
    Student_Name: profile.full_name,
    Guardian_Name: profile.guardian_name,
    Mobile_Verified: profile.mobile_verified,
    Education_Level: profile.education_level,
    Category: profile.category,
    Course_Class_Trade: profile.course_class_trade,
    Year_Semester: profile.year_semester,
    District: profile.district,
    Mandal: profile.mandal,
    Institution_Name: profile.institution_name,
    Institution_Type: profile.institution_type,
    Medium: profile.medium,
    Guardian_Consent: profile.guardian_consent ? 'Yes' : 'No',
    Account_Status: profile.account_status,
    Photo_Reference_ID: profile.photo_reference_id || '',
  };

  try {
    const sheetResponse = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: GOOGLE_APPS_SCRIPT_SHARED_SECRET,
        tab: 'Student_Registration',
        data: sheetRow,
      }),
      signal: AbortSignal.timeout(12000),
    });
    const result = await sheetResponse.json();
    if (!sheetResponse.ok || result.ok !== true) throw new Error(`Apps Script rejected the write (${sheetResponse.status}).`);
    await updateSyncStatus(user.id, 'synced');
    return jsonResponse(200, { status: 'synced', message: 'Google Sheets registration confirmed.' });
  } catch (error) {
    console.error('Registration Sheets synchronization failed.', error instanceof Error ? error.message : 'Unknown sync error');
    try {
      await updateSyncStatus(user.id, 'failed');
    } catch (statusError) {
      console.error('Could not record the Sheets sync failure.', statusError instanceof Error ? statusError.message : 'Unknown status error');
    }
    return jsonResponse(502, { status: 'failed', message: 'Google Sheets sync failed; the Supabase registration is saved.' });
  }
}
