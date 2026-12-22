
/* ========================================
   STUDYSPACE - SUPABASE CONNECTION
   Private Authentication + Database
======================================== */

const SUPABASE_URL =
  "https://yagiifmpzavaswpnouac.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_l4qypPEm-cSwUme8Hk3p9Q_qd-KuRve";

// Create Supabase connection
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// Make connection available to app.js
window.supabaseClient = supabaseClient;

// Store current user
let studySpaceUser = null;

// Anonymous user authentication
async function signInAnonymous() {
  const {
    data: { session },
    error: sessionError
  } = await supabaseClient.auth.getSession();

  if (sessionError) {
    throw sessionError;
  }

  if (session) {
    studySpaceUser = session.user;
    return studySpaceUser;
  }

  const { data, error } =
    await supabaseClient.auth.signInAnonymously();

  if (error) {
    throw error;
  }

  studySpaceUser = data.user;

  return studySpaceUser;
}

// Start authentication before app.js loads its data
window.studySpaceReady = signInAnonymous()
  .then((user) => {
    window.studySpaceUser = user;

    console.log("StudySpace connected successfully!");
    console.log("User ID:", user.id);

    return user;
  })
  .catch((error) => {
    console.error(
      "StudySpace connection failed:",
      error.message
    );

    throw error;
  });
