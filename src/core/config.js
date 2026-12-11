    function logoMarkup(className) {
      return `<div class="${className} credit-mark"><span>made by GEEKS M.Y</span><small>Special Thanks to SOON.D</small></div>`;
    }
    const STORAGE_KEY = "mini4wdTournamentLiveState";
    const ROSTER_KEY = "mini4wdRosterDB";
    const RECENT_PARTICIPANTS_KEY = "mini4wdRecentParticipantIds";
    const PENDING_PARTICIPANTS_KEY = "mini4wdPendingParticipantsText";

    const DEFAULT_TOURNAMENT_ID = "open-class-20260522";
    const FIREBASE_CONFIG = {
      apiKey: "AIzaSyB6xeY68_H0CFR3en1d5ksUmet_nvQy8y0",
      authDomain: "geeks-46794.firebaseapp.com",
      databaseURL: "https://geeks-46794-default-rtdb.firebaseio.com",
      projectId: "geeks-46794",
      storageBucket: "geeks-46794.firebasestorage.app",
      messagingSenderId: "265761666359",
      appId: "1:265761666359:web:538d8e8ca142ad109ed6b2",
      measurementId: "G-94MJJRQZME"
    };
