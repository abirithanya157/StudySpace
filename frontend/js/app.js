/* =========================================================
   STUDYSPACE - COMPLETE APPLICATION
   Lavender + Pink Personal Library
========================================================= */

(() => {
  "use strict";

  const db = window.supabaseClient;
  const BUCKET = "StudySpace-files";

  let user = null;
  let subjectList = [];
  let currentSubject = null;
  let currentUnit = null;
  let currentFolder = null;
  let allFolders = [];
  let libraryView = "grid";
  let librarySearch = "";

  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);

  function message(msg) {
    let el = $("#ssToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "ssToast";
      document.body.appendChild(el);
    }

    el.textContent = msg;
    el.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:999999;
      background:#7955d9;color:white;padding:14px 20px;
      border-radius:13px;box-shadow:0 5px 25px #28154255;
      font-size:14px;max-width:85vw;
    `;

    clearTimeout(el.timer);
    el.timer = setTimeout(() => el.remove(), 4000);
  }

  function report(error) {
    console.error("StudySpace error:", error);
    message(error?.message || "Something went wrong.");
  }

  function checkUser() {
    if (!user?.id) throw new Error("Login not completed. Refresh the page.");
  }

  /* ================= APP STYLES ================= */

  function addAppStyles() {
    if ($("#ssAppStyles")) return;

    const style = document.createElement("style");
    style.id = "ssAppStyles";

    style.textContent = `
      .ss-modal-bg {
        position:fixed!important;inset:0!important;z-index:999990!important;
        display:flex!important;align-items:center!important;
        justify-content:center!important;padding:15px!important;
        background:rgba(36,22,56,.55)!important;
        backdrop-filter:blur(6px);
      }
      .ss-modal {
        width:min(780px,100%);max-height:88vh;overflow:auto;
        padding:25px;border-radius:22px;background:#fffaff;
        color:#302747;box-shadow:0 15px 55px #28154255;
        border:1px solid #eadfff;animation:ssPopup .2s ease-out;
      }
      @keyframes ssPopup {
        from {opacity:0;transform:scale(.94) translateY(8px);}
        to {opacity:1;transform:scale(1) translateY(0);}
      }
      .ss-modal h2,.ss-modal h3 {color:#7654d8;}
      .ss-modal h2 {margin:0 0 15px;}
      .ss-modal h3 {margin:20px 0 10px;}
      .ss-close {
        float:right;border:0;background:transparent;
        color:#7654d8;font-size:25px;cursor:pointer;
      }
      .ss-input {
        width:100%;box-sizing:border-box;padding:12px;
        border:1px solid #ded1f5;border-radius:11px;
        margin:7px 0;background:white;color:#302747;
      }
      .ss-btn {
        border:0;border-radius:10px;padding:10px 15px;
        background:#7958d8;color:white;cursor:pointer;
        font-weight:600;font-size:14px;transition:.2s ease;
      }
      .ss-btn:hover {
        box-shadow:0 0 14px #a67ce855;transform:translateY(-1px);
      }
      .ss-btn:disabled {opacity:.6;cursor:not-allowed;}
      .ss-btn.light {background:#eee7ff;color:#694bb9;}
      .ss-btn.red {background:#ffe8ee;color:#bb3e68;}
      .ss-actions {display:flex;gap:7px;flex-wrap:wrap;}
      .ss-item {
        display:flex;align-items:center;justify-content:space-between;
        gap:12px;flex-wrap:wrap;background:#fff;
        border:1px solid #e9def8;border-radius:13px;
        padding:13px;margin:10px 0;
      }
      .ss-item:hover {box-shadow:0 5px 18px #9d7cdb22;}
      .ss-empty {padding:20px;text-align:center;color:#9185a3;}
      .ss-small {font-size:12px;color:#897e9b;margin-top:4px;}
      .ss-file-name {overflow-wrap:anywhere;flex:1;min-width:130px;}
      .ss-modal label {font-size:13px;color:#796b91;}
      .ss-ai-panel {
        margin-top:25px;padding:20px;border:1px solid #d9c8f5;
        border-radius:16px;background:linear-gradient(135deg,#f8f4ff,#fff7fc);
        box-shadow:0 5px 20px #9d7cdb16;
      }
      .ss-ai-panel h3 {margin-top:0;}
      .ss-ai-result {
        display:none;margin-top:18px;padding:15px;background:white;
        border:1px solid #e5d9f8;border-radius:12px;
        white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;
        max-height:450px;overflow:auto;color:#302747;
      }
      .ss-choose-file {
        display:inline-flex;align-items:center;gap:8px;
        padding:11px 17px;border-radius:10px;
        background:#7958d8;color:white!important;
        font-size:14px;font-weight:600;cursor:pointer;
      }
      .ss-selected-file {
        display:inline-block;margin-left:10px;
        color:#796b91;font-size:13px;overflow-wrap:anywhere;
      }
      .ss-confirm-box {
        width:min(390px,100%);background:#fffaff;padding:28px;
        border-radius:22px;text-align:center;
        box-shadow:0 15px 55px #28154255;border:1px solid #eadfff;
        animation:ssPopup .2s ease-out;
      }
      .ss-confirm-icon {
        width:58px;height:58px;margin:0 auto 15px;
        display:flex;align-items:center;justify-content:center;
        border-radius:50%;background:#ffeaf0;color:#d34d72;font-size:27px;
      }
      .ss-confirm-box h3 {color:#6845a0;margin:0 0 10px;font-size:20px;}
      .ss-confirm-box p {color:#897e9b;font-size:14px;line-height:1.6;margin-bottom:22px;}
      .ss-confirm-actions {display:flex;justify-content:center;gap:12px;}
      .ss-confirm-actions button {
        min-width:105px;padding:11px 18px;border:0;
        border-radius:10px;font-weight:600;cursor:pointer;
      }
      .ss-confirm-cancel {background:#eee7ff;color:#694bb9;}
      .ss-confirm-delete {background:#e66b91;color:white;}
      .ss-library {
        margin-top:20px;padding:22px;border-radius:22px;
        background:linear-gradient(145deg,#fffaff,#faf5ff);
        border:1px solid #eadcfb;box-shadow:0 8px 28px #a78bdb16;
      }
      .ss-library-heading {
        display:flex;justify-content:space-between;
        align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px;
      }
      .ss-library-heading h2 {color:#7654d8;margin:0;font-size:23px;}
      .ss-library-search {
        width:100%;box-sizing:border-box;padding:13px 16px;
        border:1px solid #e2d5f5;border-radius:13px;
        background:white;color:#302747;font-size:14px;
        outline:none;margin-bottom:15px;
      }
      .ss-library-search:focus {
        border-color:#a783e8;box-shadow:0 0 0 3px #a783e822;
      }
      .ss-library-toolbar {
        display:flex;align-items:center;gap:9px;
        flex-wrap:wrap;margin-bottom:17px;
      }
      .ss-library-breadcrumb {color:#796b91;font-size:13px;margin:12px 0 18px;}
      .ss-library-breadcrumb strong {color:#7955d9;}
      .ss-library-section-title {color:#684b9e;font-size:16px;margin:20px 0 12px;}
      .ss-library-grid {
        display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));
        gap:13px;
      }
      .ss-library-card {
        min-width:0;padding:16px;border-radius:16px;
        background:white;border:1px solid #eadcfb;
        transition:.2s ease;position:relative;
      }
      .ss-library-card:hover {
        transform:translateY(-3px);box-shadow:0 8px 23px #a783e833;
        border-color:#d4b9f6;
      }
      .ss-library-card .ss-card-icon {
        width:53px;height:53px;border-radius:15px;
        display:flex;align-items:center;justify-content:center;
        font-size:28px;margin-bottom:12px;
        background:linear-gradient(135deg,#f4eaff,#ffeaf4);
      }
      .ss-library-card .ss-card-name {
        font-weight:650;color:#49365f;font-size:14px;
        overflow-wrap:anywhere;min-height:38px;margin-bottom:5px;
      }
      .ss-library-card .ss-card-meta {color:#9a8ca9;font-size:11px;margin-bottom:12px;}
      .ss-library-card .ss-card-actions {display:flex;gap:6px;flex-wrap:wrap;}
      .ss-library-card .ss-btn {padding:7px 10px;font-size:11px;}
      .ss-library-list .ss-library-card {
        display:flex;align-items:center;gap:13px;margin-bottom:9px;padding:12px;
      }
      .ss-library-list .ss-card-icon {flex-shrink:0;margin:0;width:44px;height:44px;}
      .ss-library-list .ss-card-info {flex:1;min-width:100px;}
      .ss-library-list .ss-card-name {min-height:0;margin:0 0 4px;}
      .ss-library-list .ss-card-meta {margin:0;}
      .ss-library-list .ss-card-actions {justify-content:flex-end;}
      .ss-view-active {background:#7958d8!important;color:white!important;}
      .ss-library-back {margin-bottom:12px;}
      @media(max-width:550px) {
        .ss-modal {padding:17px;}
        .ss-item {align-items:flex-start;}
        .ss-selected-file {display:block;margin:10px 0 0;}
        .ss-library {padding:14px;}
        .ss-library-list .ss-library-card {flex-wrap:wrap;}
      }
    `;

    document.head.appendChild(style);
  }

  /* ================= MODALS ================= */

  function closeModal() {
    $(".ss-modal-bg")?.remove();
  }

  function modal(title, html) {
    closeModal();

    const bg = document.createElement("div");
    bg.className = "ss-modal-bg";
    bg.innerHTML = `
      <div class="ss-modal">
        <button class="ss-close" type="button">×</button>
        <h2>${esc(title)}</h2>
        <div class="ss-modal-body">${html}</div>
      </div>
    `;

    bg.addEventListener("click", e => {
      if (e.target === bg) closeModal();
    });

    $(".ss-close", bg).onclick = closeModal;
    document.body.appendChild(bg);
    return $(".ss-modal-body", bg);
  }

  function askConfirm(question) {
    return new Promise(resolve => {
      const bg = document.createElement("div");
      bg.className = "ss-modal-bg";
      bg.innerHTML = `
        <div class="ss-confirm-box" role="dialog" aria-modal="true">
          <div class="ss-confirm-icon">🗑</div>
          <h3>Are you sure?</h3>
          <p>${esc(question)}</p>
          <div class="ss-confirm-actions">
            <button type="button" class="ss-confirm-cancel">Cancel</button>
            <button type="button" class="ss-confirm-delete">Delete</button>
          </div>
        </div>
      `;

      let answered = false;

      function finish(value) {
        if (answered) return;
        answered = true;
        bg.remove();
        document.removeEventListener("keydown", onKey);
        resolve(value);
      }

      function onKey(e) {
        if (e.key === "Escape") finish(false);
      }

      $(".ss-confirm-cancel", bg).onclick = () => finish(false);
      $(".ss-confirm-delete", bg).onclick = () => finish(true);
      bg.addEventListener("click", e => {
        if (e.target === bg) finish(false);
      });

      document.addEventListener("keydown", onKey);
      document.body.appendChild(bg);
      $(".ss-confirm-cancel", bg).focus();
    });
  }

  /* ================= FILE SUPPORT ================= */

  function getExtension(name) {
    const parts = String(name || "").split("?")[0].split(".");
    return parts.length > 1 ? parts.pop().toLowerCase() : "";
  }

  function fileIcon(name) {
    const icons = {
      pdf:"📕",ppt:"📊",pptx:"📊",doc:"📘",docx:"📘",
      xls:"📗",xlsx:"📗",csv:"📗",txt:"📄",rtf:"📄",
      jpg:"🖼️",jpeg:"🖼️",png:"🖼️",gif:"🖼️",webp:"🖼️",
      mp4:"🎬",webm:"🎬",mp3:"🎵",wav:"🎵",
      zip:"🗜️",rar:"🗜️",json:"📋"
    };
    return icons[getExtension(name)] || "📄";
  }

  function checkFile(file) {
    if (!file) {
      message("Please choose a file.");
      return false;
    }
    if (file.size === 0) {
      message("This file is empty.");
      return false;
    }
    return true;
  }

  function makeId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }

  async function uploadFile(file, path) {
    const { error } = await db.storage.from(BUCKET).upload(path, file, {
      upsert:false,
      cacheControl:"3600",
      contentType:file.type || "application/octet-stream"
    });
    if (error) throw error;
    return path;
  }

  async function downloadFile(path, name) {
    checkUser();
    if (!path) throw new Error("File storage path is missing.");

    const { data, error } = await db.storage.from(BUCKET)
      .createSignedUrl(path, 3600, {download:name || true});
    if (error) throw error;

    const a = document.createElement("a");
    a.href = data.signedUrl;
    a.download = name || "download";
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function openFile(path, name) {
    checkUser();
    if (!path) throw new Error("File storage path is missing.");

    const newTab = window.open("about:blank", "_blank");
    if (!newTab) throw new Error("Please allow pop-ups for StudySpace.");

    try {
      const { data, error } = await db.storage.from(BUCKET)
        .createSignedUrl(path, 3600);
      if (error) throw error;

      const ext = getExtension(name || path);
      const officeFiles = ["doc","docx","ppt","pptx","xls","xlsx"];
      let viewerUrl = data.signedUrl;

      if (officeFiles.includes(ext)) {
        viewerUrl = "https://view.officeapps.live.com/op/view.aspx?src=" +
          encodeURIComponent(data.signedUrl);
      }

      newTab.location.replace(viewerUrl);
      message("Opening " + (name || "file") + "...");
    } catch (error) {
      newTab.close();
      throw error;
    }
  }

  async function removeStorage(path) {
    if (!path) return;
    const { error } = await db.storage.from(BUCKET).remove([path]);
    if (error) throw error;
  }

  /* ================= SUBJECTS ================= */

  
async function loadSubjects() {
  checkUser();

  const { data, error } = await db.from("subjects")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at");

  if (error) throw error;

  subjectList = data || [];

  renderSubjects();
}


  function renderSubjects() {
    const grid = $("#subjectGrid");
    if (!grid) return;

    grid.innerHTML = "";

    if (!subjectList.length) {
      grid.innerHTML = `<p class="ss-empty">No subjects. Add your first subject.</p>`;
      return;
    }

    subjectList.forEach((subject,index) => {
      const card = document.createElement("article");
      card.className = "subject-card";
      const icons = ["▥","{ }","⌘"];
      const colours = ["blue","purple","green"];

      card.innerHTML = `
        <div class="subject-icon ${colours[index % 3]}">${icons[index % 3]}</div>
        <h3>${esc(subject.name)}</h3>
        <p class="muted">Open and manage your units</p>
        <button class="text-button ss-open-subject" type="button">Open subject →</button>
        <button class="ss-btn red ss-delete-subject" type="button">Delete</button>
      `;

      $(".ss-open-subject",card).onclick = () => openSubject(subject.id);
      $(".ss-delete-subject",card).onclick = () => deleteSubject(subject.id);
      grid.appendChild(card);
    });
  }

  function addSubject() {
    const body = modal("Add New Subject", `
      <form id="ssSubjectForm">
        <input class="ss-input" id="ssSubjectName"
          placeholder="Subject name" maxlength="100" required>
        <div class="ss-actions">
          <button class="ss-btn" type="submit">Create Subject</button>
          <button class="ss-btn light" type="button" id="ssCancel">Cancel</button>
        </div>
      </form>
    `);

    $("#ssCancel",body).onclick = closeModal;

    $("#ssSubjectForm",body).onsubmit = async e => {
      e.preventDefault();
      try {
        checkUser();
        const name = $("#ssSubjectName",body).value.trim();
        if (!name) return;

        const { error } = await db.from("subjects").insert({
          user_id:user.id,name
        });
        if (error) throw error;

        closeModal();
        await loadSubjects();
        message("Subject created!");
      } catch(error) { report(error); }
    };
  }

  async function deleteSubject(id) {
    if (!await askConfirm("Delete this subject and its units and files?")) return;

    try {
      checkUser();
      const { data:units,error } = await db.from("units")
        .select("id").eq("subject_id",id).eq("user_id",user.id);
      if (error) throw error;

      for (const unit of (units || [])) await deleteUnitData(unit.id);

      const { error:deleteError } = await db.from("subjects")
        .delete().eq("id",id).eq("user_id",user.id);
      if (deleteError) throw deleteError;

      await loadSubjects();
      message("Subject deleted.");
    } catch(error) { report(error); }
  }

  /* ================= UNITS + AI ================= */

  async function openSubject(id) {
    try {
      checkUser();
      currentSubject = subjectList.find(s => s.id === id);
      if (!currentSubject) throw new Error("Subject not found.");

      const { data,error } = await db.from("units")
        .select("*").eq("subject_id",id).eq("user_id",user.id)
        .order("created_at");
      if (error) throw error;

      renderUnits(data || []);
    } catch(error) { report(error); }
  }

  function renderUnits(units) {
    const body = modal(currentSubject.name, `
      <p class="ss-small">Subject units and study materials</p>
      <div class="ss-actions" style="margin:15px 0">
        <button class="ss-btn" id="ssAddUnit">＋ Add Unit</button>
      </div>
      <div id="ssUnitsList"></div>
      <section class="ss-ai-panel" style="margin-top:22px;">
        <h3>🤖 Generate AI Answers</h3>
        <p class="ss-small">Choose one Unit to use only its materials, or choose All Units to use this Subject's materials together.</p>
        <label for="ssSubjectUnitSelector" style="display:block;margin:12px 0 5px;font-weight:600;">Select reference Unit</label>
        <select id="ssSubjectUnitSelector" class="ss-input">
          <option value="all">All Units in this Subject</option>
          ${units.map(unit => `<option value="${esc(unit.id)}">${esc(unit.name)}</option>`).join("")}
        </select>
        <div style="margin:13px 0;">
          <label for="ssSubjectQuestionFiles" style="display:block;margin-bottom:8px;font-weight:600;">Upload Question Paper</label>
          <label for="ssSubjectQuestionFiles" class="ss-choose-file">📎 Choose Question Paper</label>
          <input id="ssSubjectQuestionFiles" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.rtf,.odt,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.md,.json,.html,.xml" style="display:none;">
          <span id="ssSubjectQuestionNames" class="ss-selected-file">No files chosen</span>
        </div>
        <button class="ss-btn" id="ssSubjectGenerateAnswers" type="button" ${units.length ? "" : "disabled"}>✨ Generate AI Answers</button>
        <div id="ssSubjectAIResult" class="ss-ai-result" style="display:none;"></div>
        <button class="ss-btn light" id="ssSubjectDownloadAnswerPDF" type="button" style="display:none;margin-top:10px;">⬇ Download Answers PDF</button>
        <h3 style="margin-top:22px;">📁 Saved AI Answers</h3>
        <p class="ss-small">Previously generated answers are saved here. Open or download them without generating again.</p>
        <div id="ssSavedAnswerHistory"><div class="ss-empty">Loading saved answers...</div></div>
      </section>
    `);

    $("#ssAddUnit",body).onclick = addUnit;
    const list = $("#ssUnitsList",body);

    setupSubjectAnswerGenerator(body, units);
    loadSubjectAnswerHistory(body);

    if (!units.length) {
      list.innerHTML = `<div class="ss-empty">📚 No units yet. Click Add Unit.</div>`;
    } else {
      units.forEach(unit => {
        const row = document.createElement("div");
        row.className = "ss-item";
        row.innerHTML = `
          <div class="ss-file-name">
            <strong>📘 ${esc(unit.name)}</strong>
            <div class="ss-small">Open this unit</div>
          </div>
          <div class="ss-actions">
            <button class="ss-btn ss-open-unit">Open</button>
            <button class="ss-btn red ss-delete-unit">Delete</button>
          </div>
        `;
        $(".ss-open-unit",row).onclick = () => openUnit(unit.id);
        $(".ss-delete-unit",row).onclick = () => deleteUnit(unit.id);
        list.appendChild(row);
      });
    }
  }

  async function loadSubjectAnswerHistory(body) {
    const historyBox = $("#ssSavedAnswerHistory", body);
    if (!historyBox || !currentSubject || !user?.id) return;

    try {
      const { data, error } = await db.from("ai_answer_history").select("*")
        .eq("subject_id", currentSubject.id).eq("user_id", user.id)
        .order("created_at", { ascending: false }).limit(30);

      if (error) throw error;

      if (!data?.length) {
        historyBox.innerHTML = '<div class="ss-empty">No saved answers yet. Generate answers once; they will appear here.</div>';
        return;
      }

      historyBox.innerHTML = data.map(item => `
        <div class="ss-item" data-answer-id="${esc(item.id)}">
          <div class="ss-file-name">
            <strong>📄 ${esc(item.question_title || "Question Paper")}</strong>
            <div class="ss-small">${new Date(item.created_at).toLocaleString()} · ${esc(item.unit_selection || "Selected Units")}</div>
          </div>
          <div class="ss-actions">
            <button class="ss-btn light ss-view-saved-answer" type="button">View</button>
            <button class="ss-btn ss-download-saved-answer" type="button">Download PDF</button>
          </div>
        </div>
      `).join("");

      $$(".ss-item[data-answer-id]", historyBox).forEach(row => {
        const item = data.find(x => x.id === row.dataset.answerId);

        $(".ss-view-saved-answer", row).onclick = () => {
          modal(item.question_title || "Saved AI Answers", `
            <div style="white-space:pre-wrap;line-height:1.7;overflow-wrap:anywhere;">
              ${esc(item.answer_text || "No saved answer text.")}
            </div>
          `);
        };

        $(".ss-download-saved-answer", row).onclick = async () => {
          try {
            if (!item.answer_pdf_path) {
              throw new Error("PDF file is not available for this saved answer.");
            }

            const { data: signed, error: signError } = await db.storage
              .from(BUCKET).createSignedUrl(item.answer_pdf_path, 3600);

            if (signError) throw signError;

            const a = document.createElement("a");
            a.href = signed.signedUrl;
            a.download = `StudySpace_Answers_${item.id.slice(0,8)}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
          } catch (error) { report(error); }
        };
      });
    } catch (error) {
      historyBox.innerHTML = `
        <div class="ss-empty">
          Could not load saved answers: ${esc(error.message || error)}
        </div>`;
      console.error("AI answer history:", error);
    }
  }

  /* ================= SAVE AI ANSWER ================= */

  async function saveGeneratedAnswer(answerText, pdfBlob, questionFiles, selectedUnitId, chosenUnits) {
    checkUser();

    const answerId = makeId();
    const folder = `${user.id}/ai-answers/${currentSubject.id}/${answerId}`;
    const pdfPath = `${folder}/StudySpace_Answers.pdf`;

    const unitSelection = selectedUnitId === "all"
      ? "All Units in this Subject"
      : (chosenUnits[0]?.name || "Selected Unit");

    const { error: uploadError } = await db.storage.from(BUCKET).upload(
      pdfPath,
      pdfBlob,
      {
        upsert: false,
        contentType: "application/pdf"
      }
    );

    if (uploadError) throw uploadError;

    const { error: insertError } = await db.from("ai_answer_history").insert({
      id: answerId,
      user_id: user.id,
      subject_id: currentSubject.id,
      unit_ids: chosenUnits.map(unit => unit.id),
      unit_selection: unitSelection,
      question_title: questionFiles.map(file => file.name).join(", "),
      question_files: questionFiles.map(file => file.name),
      answer_text: answerText,
      answer_pdf_path: pdfPath
    });

    if (insertError) {
      // Remove the uploaded PDF if the database record cannot be saved.
      // This cleanup must not remove the answer already displayed to the user.
      try {
        await db.storage.from(BUCKET).remove([pdfPath]);
      } catch (cleanupError) {
        console.warn("Could not remove unused answer PDF:", cleanupError);
      }

      throw insertError;
    }

    return answerId;
  }

  /* ================= AI ANSWER GENERATOR ================= */

  function setupSubjectAnswerGenerator(body, units) {
    const selector = $("#ssSubjectUnitSelector", body);
    const questionInput = $("#ssSubjectQuestionFiles", body);
    const questionNames = $("#ssSubjectQuestionNames", body);
    const generateButton = $("#ssSubjectGenerateAnswers", body);
    const resultBox = $("#ssSubjectAIResult", body);
    const downloadButton = $("#ssSubjectDownloadAnswerPDF", body);

    let answerPdfUrl = null;

    questionInput.onchange = () => {
      questionNames.textContent = questionInput.files.length
        ? [...questionInput.files].map(file => file.name).join(", ")
        : "No files chosen";
    };

    downloadButton.onclick = () => {
      if (!answerPdfUrl) return;

      const link = document.createElement("a");
      link.href = answerPdfUrl;
      link.download = `StudySpace_${(currentSubject.name || "Subject")
        .replace(/[^a-z0-9_-]/gi, "_")}_Answers.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    generateButton.onclick = async () => {
      const questionFiles = [...questionInput.files];

      const allowed = [
        "pdf", "jpg", "jpeg", "png", "webp", "gif",
        "doc", "docx", "rtf", "odt", "ppt", "pptx",
        "xls", "xlsx", "csv", "txt", "md", "json", "html", "xml"
      ];

      if (!questionFiles.length) {
        message("Please choose a question paper file.");
        return;
      }

      if (questionFiles.some(file => !allowed.includes(getExtension(file.name)))) {
        message("Unsupported file type. Choose a supported document or image.");
        return;
      }

      if (questionFiles.some(file => !checkFile(file))) return;

      if (questionFiles.some(file => file.size > 20 * 1024 * 1024)) {
        message("Each question file must be smaller than 20 MB.");
        return;
      }

      const selectedUnitId = selector.value;

      const chosenUnits = selectedUnitId === "all"
        ? units
        : units.filter(unit => unit.id === selectedUnitId);

      if (!chosenUnits.length) {
        message("This Subject has no Units yet.");
        return;
      }

      generateButton.disabled = true;
      generateButton.textContent = "⏳ Reading selected materials...";

      resultBox.style.display = "block";
      resultBox.textContent =
        "StudySpace AI is checking the question paper against the selected Unit materials only...";

      downloadButton.style.display = "none";

      if (answerPdfUrl) {
        URL.revokeObjectURL(answerPdfUrl);
        answerPdfUrl = null;
      }

      try {
        checkUser();

        const unitIds = chosenUnits.map(unit => unit.id);

        // Fetch materials only from the selected Unit(s).
        const { data: refs, error: materialsError } = await db
          .from("materials")
          .select("*")
          .in("unit_id", unitIds)
          .eq("user_id", user.id)
          .order("created_at");

        if (materialsError) throw materialsError;

        if (!refs?.length) {
          throw new Error("No uploaded study materials found in the selected Unit(s).");
        }

        const readableRefs = refs.filter(reference => reference.storage_path);

        if (!readableRefs.length) {
          throw new Error("No readable reference files found in the selected Unit(s).");
        }

        const formData = new FormData();

        questionFiles.forEach(file => {
          formData.append("question_files", file, file.name);
        });

        resultBox.textContent =
          `Found ${readableRefs.length} reference file(s). Preparing them for AI...`;

        // Download the selected Unit's files from Supabase Storage.
        const referenceBlobs = await Promise.all(
          readableRefs.map(async reference => {
            const { data: signedData, error: signedError } = await db.storage
              .from(BUCKET)
              .createSignedUrl(reference.storage_path, 3600);

            if (signedError) throw signedError;

            const fileResponse = await fetch(signedData.signedUrl);

            if (!fileResponse.ok) {
              throw new Error(
                "Could not download reference material: " +
                (reference.name || "Unknown file")
              );
            }

            const blob = await fileResponse.blob();

            const unit = chosenUnits.find(item => item.id === reference.unit_id);
            const unitName = unit?.name || "Selected Unit";
            const originalName = reference.name || "unit-material";

            return {
              blob,
              name: `${unitName}_${originalName}`
                .replace(/[^a-zA-Z0-9._-]/g, "_")
            };
          })
        );

        referenceBlobs.forEach(item => {
          formData.append("reference_files", item.blob, item.name);
        });

        const referenceCount = referenceBlobs.length;

        if (!referenceCount) {
          throw new Error("No reference materials could be prepared.");
        }

        resultBox.textContent =
          `Sending ${questionFiles.length} question paper(s) and ${referenceCount} reference file(s) to StudySpace AI. Please wait...`;

        // Give the backend enough time to process larger documents.
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 240000);

        let response;

        try {
          response = await fetch("https://studyspace-ai-backend-86ty.onrender.com/api/answer-questions", {
            method: "POST",
            body: formData,
            signal: controller.signal
          });
        } catch (fetchError) {
          if (fetchError.name === "AbortError") {
            throw new Error("AI request took too long. Please try again with smaller files.");
          }

          throw new Error(
            "Could not connect to the StudySpace backend. Make sure the Python server is running."
          );
        } finally {
          clearTimeout(timeoutId);
        }

        let result;

        try {
          result = await response.json();
        } catch {
          throw new Error("The backend returned an invalid response. Check the Python terminal.");
        }

        if (!response.ok) {
          const detail = typeof result.detail === "string"
            ? result.detail
            : JSON.stringify(result.detail || result);

          throw new Error(detail || "AI generation failed.");
        }

        if (!result.answers || !String(result.answers).trim()) {
          throw new Error("AI did not return any answer text.");
        }

        // IMPORTANT: Display the AI answer immediately.
        // Saving to history is a separate step and cannot erase this answer.
        resultBox.textContent = result.answers;

        if (!result.answer_pdf_base64) {
          throw new Error("AI returned the answer, but the PDF could not be created.");
        }

        const binary = atob(result.answer_pdf_base64);
        const bytes = new Uint8Array(binary.length);

        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        const answerPdfBlob = new Blob([bytes], {
          type: "application/pdf"
        });

        answerPdfUrl = URL.createObjectURL(answerPdfBlob);
        downloadButton.style.display = "inline-block";

        // Save history separately. A history error will NOT hide the answer.
        try {
          resultBox.textContent =
            result.answers + "\n\n💾 Saving this answer to Saved AI Answers...";

          await saveGeneratedAnswer(
            result.answers,
            answerPdfBlob,
            questionFiles,
            selectedUnitId,
            chosenUnits
          );

          await loadSubjectAnswerHistory(body);

          resultBox.textContent = result.answers;

          message("AI answers generated and saved successfully!");
        } catch (saveError) {
          console.error("Answer generated, but history saving failed:", saveError);

          resultBox.textContent = result.answers;

          message(
            "AI answers generated! You can download the PDF. Saving to history failed: " +
            (saveError.message || "Unknown error")
          );
        }

        console.log("AI answer generation completed.", {
          referenceCount,
          selectedUnit: selectedUnitId,
          answerReceived: true
        });

      } catch (error) {
        console.error("AI generation error:", error);

        // Only show an error when the generation process itself failed.
        resultBox.textContent =
          "Error: " + (error.message || "Could not generate answers.");

        report(error);

      } finally {
        generateButton.disabled = false;
        generateButton.textContent = "✨ Generate AI Answers";
      }
    };
  }

  function addUnit() {
    const body = modal("Create Unit",`
      <form id="ssUnitForm">
        <input class="ss-input" id="ssUnitName"
          placeholder="Unit name" required maxlength="100">
        <div class="ss-actions">
          <button class="ss-btn" type="submit">Create Unit</button>
          <button class="ss-btn light" type="button" id="ssUnitCancel">Cancel</button>
        </div>
      </form>
    `);

    $("#ssUnitCancel",body).onclick = () => openSubject(currentSubject.id);

    $("#ssUnitForm",body).onsubmit = async e => {
      e.preventDefault();

      try {
        checkUser();
        const name = $("#ssUnitName",body).value.trim();
        if (!name) return;

        const { error } = await db.from("units").insert({
          user_id:user.id,
          subject_id:currentSubject.id,
          name
        });

        if (error) throw error;

        await openSubject(currentSubject.id);
        message("Unit created!");
      } catch(error) { report(error); }
    };
  }

  async function deleteUnitData(id) {
    const { data:materials,error } = await db.from("materials")
      .select("id,storage_path").eq("unit_id",id).eq("user_id",user.id);
    if (error) throw error;

    for (const item of (materials || [])) {
      await removeStorage(item.storage_path);
    }

    const { error:materialDeleteError } = await db.from("materials")
      .delete().eq("unit_id",id).eq("user_id",user.id);
    if (materialDeleteError) throw materialDeleteError;

    const { error:unitDeleteError } = await db.from("units")
      .delete().eq("id",id).eq("user_id",user.id);
    if (unitDeleteError) throw unitDeleteError;
  }

  async function deleteUnit(id) {
    if (!await askConfirm("Delete this unit and its uploaded materials?")) return;

    try {
      await deleteUnitData(id);
      await openSubject(currentSubject.id);
      message("Unit deleted.");
    } catch(error) { report(error); }
  }

  /* ================= UNIT MATERIALS ================= */

  function renderMaterials(materials) {
    const body = modal(currentUnit.name,`
      <p class="ss-small">${esc(currentSubject.name)} / ${esc(currentUnit.name)}</p>
      <h3>Upload Study Material</h3>
      <div style="margin:15px 0;">
        <label for="ssMaterialInput" class="ss-choose-file">📎 Choose File</label>
        <input id="ssMaterialInput" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.rtf,.odt,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.md,.json,.html,.xml" style="display:none;">
        <span id="ssMaterialSelectedFile" class="ss-selected-file">No file chosen</span>
      </div>
      <button class="ss-btn" id="ssUploadMaterial" type="button">⬆ Upload File</button>
      <h3>Uploaded Materials</h3>
      <div id="ssMaterialsList"></div>
      <button class="ss-btn light" id="ssBackToUnits" type="button">← Back to Units</button>
    `);

    $("#ssMaterialInput",body).onchange = function() {
      const file = this.files[0];
      $("#ssMaterialSelectedFile",body).textContent =
        file ? file.name : "No file chosen";
    };

    $("#ssBackToUnits",body).onclick = () => openSubject(currentSubject.id);

    $("#ssUploadMaterial",body).onclick = async () => {
      const file = $("#ssMaterialInput",body).files[0];
      if (!file || !checkFile(file)) return;

      const button = $("#ssUploadMaterial",body);
      button.disabled = true;
      button.textContent = "Uploading...";

      try {
        checkUser();

        const path = `${user.id}/subjects/${currentSubject.id}/units/${currentUnit.id}/${makeId()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;

        await uploadFile(file,path);

        const { error } = await db.from("materials").insert({
          user_id:user.id,
          unit_id:currentUnit.id,
          name:file.name,
          file_url:"",
          file_type:file.type || getExtension(file.name),
          storage_path:path
        });

        if (error) {
          await removeStorage(path);
          throw error;
        }

        message("File uploaded successfully!");
        await openUnit(currentUnit.id);

      } catch(error) {
        report(error);
        button.disabled = false;
        button.textContent = "⬆ Upload File";
      }
    };

    const list = $("#ssMaterialsList",body);

    if (!materials.length) {
      list.innerHTML = `<div class="ss-empty">No files uploaded yet.</div>`;
      return;
    }

    materials.forEach(file => {
      const row = document.createElement("div");
      row.className = "ss-item";
      row.innerHTML = `
        <div class="ss-file-name">
          <strong>${fileIcon(file.name)} ${esc(file.name)}</strong>
        </div>
        <div class="ss-actions">
          <button class="ss-btn light ss-download">Download</button>
          <button class="ss-btn ss-open-file">Open</button>
          <button class="ss-btn red ss-remove">Delete</button>
        </div>
      `;

      $(".ss-download",row).onclick = async () => {
        try { await downloadFile(file.storage_path,file.name); }
        catch(error) { report(error); }
      };

      $(".ss-open-file",row).onclick = async () => {
        try { await openFile(file.storage_path,file.name); }
        catch(error) { report(error); }
      };

      $(".ss-remove",row).onclick = async () => {
        if (!await askConfirm("Delete this material?")) return;

        try {
          await removeStorage(file.storage_path);

          const { error } = await db.from("materials")
            .delete().eq("id",file.id).eq("user_id",user.id);
          if (error) throw error;

          await openUnit(currentUnit.id);
          message("Material deleted.");
        } catch(error) { report(error); }
      };

      list.appendChild(row);
    });
  }

  async function openUnit(id) {
    try {
      checkUser();

      const { data:unit,error:unitError } = await db.from("units")
        .select("*").eq("id",id).eq("user_id",user.id).single();
      if (unitError) throw unitError;

      currentUnit = unit;

      const { data,error } = await db.from("materials")
        .select("*").eq("unit_id",id).eq("user_id",user.id)
        .order("created_at");
      if (error) throw error;

      renderMaterials(data || []);
    } catch(error) { report(error); }
  }

  /* ================= PERSONAL LIBRARY ================= */

  async function loadLibrary() {
    checkUser();

    const { data,error } = await db.from("library_folders")
      .select("*").eq("user_id",user.id).order("created_at");
    if (error) throw error;

    allFolders = data || [];
    await renderLibrary();
  }

  async function renderLibrary() {
    const panel = $("#library");
    if (!panel) return;

    const { data:files,error } = await db.from("library_files")
      .select("*").eq("user_id",user.id)
      .order("created_at",{ascending:false});
    if (error) throw error;

    $$(".quick-row",panel).forEach(row => row.remove());

    let area = $("#ssLibraryArea",panel);

    if (!area) {
      area = document.createElement("div");
      area.id = "ssLibraryArea";
      panel.appendChild(area);
    }

    const here = allFolders.filter(f => (f.parent_id || null) === currentFolder);
    const hereFiles = (files || []).filter(f => (f.folder_id || null) === currentFolder);
    const search = librarySearch.trim().toLowerCase();

    const visibleFolders = here.filter(f => f.name.toLowerCase().includes(search));
    const visibleFiles = hereFiles.filter(f => f.name.toLowerCase().includes(search));
    const parentFolder = allFolders.find(f => f.id === currentFolder);
    const folderName = parentFolder ? parentFolder.name : "Home";

    area.innerHTML = `
      <div class="ss-library">
        <div class="ss-library-heading">
          <h2>📚 Personal Library</h2>
          <span class="ss-small">Your private study documents</span>
        </div>
        <input class="ss-library-search" id="ssLibrarySearch" type="search"
          placeholder="🔍 Search folders and documents..." value="${esc(librarySearch)}">
        <div class="ss-library-toolbar">
          <button class="ss-btn" id="ssNewFolder">＋ New Folder</button>
          <label class="ss-btn" for="ssLibraryFile" style="cursor:pointer">＋ Upload File</label>
          <input type="file" id="ssLibraryFile" hidden accept="*/*">
          <span style="flex:1"></span>
          <button class="ss-btn light ${libraryView === "grid" ? "ss-view-active" : ""}" id="ssGridView" type="button">▦ Grid</button>
          <button class="ss-btn light ${libraryView === "list" ? "ss-view-active" : ""}" id="ssListView" type="button">☷ List</button>
        </div>
        <div class="ss-library-breadcrumb">📚 Personal Library / <strong>${esc(folderName)}</strong></div>
        ${currentFolder ? `<button class="ss-btn light ss-library-back" id="ssLibraryBack">← Back to Previous Folder</button>` : ""}
        <h3 class="ss-library-section-title">📁 Folders (${visibleFolders.length})</h3>
        <div id="ssFolderList" class="${libraryView === "grid" ? "ss-library-grid" : "ss-library-list"}"></div>
        <h3 class="ss-library-section-title">📄 Documents (${visibleFiles.length})</h3>
        <div id="ssLibraryFiles" class="${libraryView === "grid" ? "ss-library-grid" : "ss-library-list"}"></div>
      </div>
    `;

    $("#ssLibrarySearch",area).oninput = e => {
      librarySearch = e.target.value;
      renderLibrary();

      const searchBox = $("#ssLibrarySearch",area);
      if (searchBox) {
        searchBox.focus();
        searchBox.setSelectionRange(searchBox.value.length,searchBox.value.length);
      }
    };

    $("#ssNewFolder",area).onclick = createFolder;

    $("#ssGridView",area).onclick = () => {
      libraryView = "grid";
      renderLibrary();
    };

    $("#ssListView",area).onclick = () => {
      libraryView = "list";
      renderLibrary();
    };

    if (currentFolder) {
      $("#ssLibraryBack",area).onclick = async () => {
        const parent = allFolders.find(f => f.id === currentFolder);
        currentFolder = parent?.parent_id || null;
        librarySearch = "";
        await renderLibrary();
      };
    }

    $("#ssLibraryFile",area).onchange = async e => {
      const file = e.target.files[0];
      if (!file || !checkFile(file)) return;

      try {
        checkUser();

        const path = `${user.id}/library/${makeId()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
        await uploadFile(file,path);

        const { error } = await db.from("library_files").insert({
          user_id:user.id,
          folder_id:currentFolder,
          name:file.name,
          storage_path:path,
          file_type:file.type || getExtension(file.name)
        });

        if (error) {
          await removeStorage(path);
          throw error;
        }

        message("File saved in Personal Library!");
        await loadLibrary();
      } catch(error) { report(error); }
    };

    const folderList = $("#ssFolderList",area);

    if (!visibleFolders.length) {
      folderList.innerHTML = `<p class="ss-empty">📂 No folders found.</p>`;
    }

    visibleFolders.forEach(folder => {
      const childCount = allFolders.filter(f => f.parent_id === folder.id).length;
      const card = document.createElement("div");
      card.className = "ss-library-card";

      card.innerHTML = `
        <div class="ss-card-icon">📁</div>
        <div class="ss-card-info">
          <div class="ss-card-name">${esc(folder.name)}</div>
          <div class="ss-card-meta">${childCount} subfolder(s)</div>
        </div>
        <div class="ss-card-actions">
          <button class="ss-btn light ss-open-folder">Open</button>
          <button class="ss-btn red ss-delete-folder">Delete</button>
        </div>
      `;

      $(".ss-open-folder",card).onclick = async () => {
        currentFolder = folder.id;
        librarySearch = "";
        await renderLibrary();
      };

      $(".ss-delete-folder",card).onclick = () => deleteFolder(folder.id);
      folderList.appendChild(card);
    });

    const fileList = $("#ssLibraryFiles",area);

    if (!visibleFiles.length) {
      fileList.innerHTML = `<p class="ss-empty">📄 No documents found.</p>`;
    }

    visibleFiles.forEach(file => {
      const card = document.createElement("div");
      card.className = "ss-library-card";

      const date = file.created_at
        ? new Date(file.created_at).toLocaleDateString()
        : "Document";

      card.innerHTML = `
        <div class="ss-card-icon">${fileIcon(file.name)}</div>
        <div class="ss-card-info">
          <div class="ss-card-name">${esc(file.name)}</div>
          <div class="ss-card-meta">Added: ${esc(date)}</div>
        </div>
        <div class="ss-card-actions">
          <button class="ss-btn light ss-download">Download</button>
          <button class="ss-btn ss-open-file">Open</button>
          <button class="ss-btn red ss-delete">Delete</button>
        </div>
      `;

      $(".ss-download",card).onclick = async () => {
        try { await downloadFile(file.storage_path,file.name); }
        catch(error) { report(error); }
      };

      $(".ss-open-file",card).onclick = async () => {
        try { await openFile(file.storage_path,file.name); }
        catch(error) { report(error); }
      };

      $(".ss-delete",card).onclick = () => deleteLibraryFile(file);
      fileList.appendChild(card);
    });
  }

  function createFolder() {
    const body = modal("Create Library Folder",`
      <form id="ssFolderForm">
        <input class="ss-input" id="ssFolderName"
          placeholder="Folder name" required maxlength="100">
        <div class="ss-actions">
          <button class="ss-btn" type="submit">Create Folder</button>
          <button class="ss-btn light" type="button" id="ssFolderCancel">Cancel</button>
        </div>
      </form>
    `);

    $("#ssFolderCancel",body).onclick = closeModal;

    $("#ssFolderForm",body).onsubmit = async e => {
      e.preventDefault();

      try {
        checkUser();
        const name = $("#ssFolderName",body).value.trim();
        if (!name) return;

        const { error } = await db.from("library_folders").insert({
          user_id:user.id,name,parent_id:currentFolder
        });
        if (error) throw error;

        closeModal();
        await loadLibrary();
        message("Folder created!");
      } catch(error) { report(error); }
    };
  }

  async function deleteLibraryFile(file) {
    if (!await askConfirm("Delete this file?")) return;

    try {
      await removeStorage(file.storage_path);

      const { error } = await db.from("library_files")
        .delete().eq("id",file.id).eq("user_id",user.id);
      if (error) throw error;

      await loadLibrary();
      message("File deleted.");
    } catch(error) { report(error); }
  }

  async function deleteFolder(id) {
    if (!await askConfirm("Delete this folder and all its contents?")) return;

    try {
      checkUser();

      async function removeFolderTree(folderId) {
        const children = allFolders.filter(f => f.parent_id === folderId);

        for (const child of children) {
          await removeFolderTree(child.id);
        }

        const { data:files,error } = await db.from("library_files")
          .select("*").eq("folder_id",folderId).eq("user_id",user.id);
        if (error) throw error;

        for (const file of (files || [])) {
          await removeStorage(file.storage_path);
        }

        const { error:fileDeleteError } = await db.from("library_files")
          .delete().eq("folder_id",folderId).eq("user_id",user.id);
        if (fileDeleteError) throw fileDeleteError;

        const { error:folderDeleteError } = await db.from("library_folders")
          .delete().eq("id",folderId).eq("user_id",user.id);
        if (folderDeleteError) throw folderDeleteError;
      }

      await removeFolderTree(id);
      currentFolder = null;
      librarySearch = "";

      await loadLibrary();
      message("Folder deleted.");
    } catch(error) { report(error); }
  }

  /* ================= TASK SCHEDULER ================= */

  async function loadTasks() {
    checkUser();

    const { data,error } = await db.from("tasks")
      .select("*").eq("user_id",user.id).order("due_at",{ascending:true});
    if (error) throw error;

    renderTasks(data || []);
  }

  function renderTasks(tasks) {
    const list = $("#taskList");
    if (!list) return;

    list.innerHTML = "";

    if (!tasks.length) {
      list.innerHTML = `<p class="muted">No tasks yet. Add your first study task.</p>`;
      return;
    }

    tasks.forEach(task => {
      const row = document.createElement("div");
      row.className = "ss-item";

      const date = task.due_at
        ? new Date(task.due_at).toLocaleString()
        : "No due date";

      row.innerHTML = `
        <div class="ss-file-name">
          <strong style="${task.completed ? "text-decoration:line-through;opacity:.55" : ""}">
            ${esc(task.name)}
          </strong>
          <div class="ss-small">📅 ${esc(date)}</div>
        </div>
        <div class="ss-actions">
          <button class="ss-btn light ss-complete">${task.completed ? "Undo" : "Complete"}</button>
          <button class="ss-btn light ss-edit">Edit</button>
          <button class="ss-btn red ss-delete">Delete</button>
        </div>
      `;

      $(".ss-complete",row).onclick = () =>
        updateTask(task.id,{completed:!task.completed});
      $(".ss-edit",row).onclick = () => taskForm(task);
      $(".ss-delete",row).onclick = () => deleteTask(task.id);

      list.appendChild(row);
    });
  }

  function taskForm(task = null) {
    const dateValue = task?.due_at
      ? new Date(new Date(task.due_at).getTime() -
          new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)
      : "";

    const body = modal(task ? "Edit Task" : "Add Study Task",`
      <form id="ssTaskForm">
        <label>Task name</label>
        <input class="ss-input" id="ssTaskName"
          value="${esc(task?.name || "")}" required maxlength="200">
        <label>Due date and time</label>
        <input class="ss-input" id="ssTaskDate"
          type="datetime-local" value="${dateValue}">
        <div class="ss-actions">
          <button class="ss-btn" type="submit">${task ? "Save Changes" : "Add Task"}</button>
          <button class="ss-btn light" type="button" id="ssTaskCancel">Cancel</button>
        </div>
      </form>
    `);

    $("#ssTaskCancel",body).onclick = closeModal;

    $("#ssTaskForm",body).onsubmit = async e => {
      e.preventDefault();

      try {
        checkUser();

        const name = $("#ssTaskName",body).value.trim();
        const date = $("#ssTaskDate",body).value;

        const values = {
          name,
          due_at:date ? new Date(date).toISOString() : null
        };

        if (task) {
          const { error } = await db.from("tasks").update(values)
            .eq("id",task.id).eq("user_id",user.id);
          if (error) throw error;
        } else {
          const { error } = await db.from("tasks").insert({
            ...values,user_id:user.id,completed:false
          });
          if (error) throw error;
        }

        closeModal();
        await loadTasks();
        message(task ? "Task updated!" : "Task added!");
      } catch(error) { report(error); }
    };
  }

  async function updateTask(id,values) {
    try {
      const { error } = await db.from("tasks").update(values)
        .eq("id",id).eq("user_id",user.id);
      if (error) throw error;

      await loadTasks();
    } catch(error) { report(error); }
  }

  async function deleteTask(id) {
    if (!await askConfirm("Delete this task?")) return;

    try {
      const { error } = await db.from("tasks")
        .delete().eq("id",id).eq("user_id",user.id);
      if (error) throw error;

      await loadTasks();
      message("Task deleted.");
    } catch(error) { report(error); }
  }

  /* ================= NAVIGATION ================= */

  function setupNavigation() {
    $$(".sidebar nav a").forEach(link => {
      link.addEventListener("click",() => {
        $$(".sidebar nav a").forEach(a => a.classList.remove("active"));
        link.classList.add("active");
      });
    });
  }

  /* ================= BUTTONS ================= */

  function setupButtons() {
    const subjectButton = $("#addSubject");
    if (subjectButton) subjectButton.addEventListener("click",addSubject);

    const taskButton = $("#addTask");
    if (taskButton) taskButton.addEventListener("click",() => taskForm());
  }

  /* ================= START ================= */

  async function start() {
    addAppStyles();
    setupNavigation();
    setupButtons();

    try {
      if (!db) {
        throw new Error("Supabase client is missing. Check supabase.js.");
      }

      if (!window.studySpaceReady) {
        throw new Error("Supabase login promise is missing. Check supabase.js.");
      }

      user = await window.studySpaceReady;

      if (!user?.id) throw new Error("Could not sign in.");

      await loadSubjects();
      await loadTasks();
      await loadLibrary();

      console.log("StudySpace loaded successfully.");

    } catch(error) {
      report(error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded",start,{once:true});
  } else {
    start();
  }

})();