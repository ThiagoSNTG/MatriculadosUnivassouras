/* Gestão de Alunos - Univassouras
   Requer supabaseClient URL + anon/public key em config.js e execução via servidor HTTPS. */
const cfg = window.APP_CONFIG || {};
const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("COLE_AQUI");
const supabaseClient = configured && window.supabase
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;
const $ = id => document.getElementById(id);
let allStudents = [], allCourses = [], filtered = [], currentPage = 1, pageSize = 25, importRows = [];

function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function statusClass(s){return /matricul/i.test(s)?"green":/pend/i.test(s)?"amber":/apto/i.test(s)?"green":""}
function showLogin(message=""){ $("login-screen").classList.remove("hidden");$("app").classList.add("hidden");$("login-message").textContent=message}
function showApp(email){$("login-screen").classList.add("hidden");$("app").classList.remove("hidden");$("user-email").textContent=email||""}
async function currentSession(){if(!supabaseClient)return showLogin("Configure a chave anon/public do supabaseClient em config.js para ativar o acesso.");const {data:{session}}=await supabaseClient.auth.getSession();if(session){showApp(session.user.email);await loadData()}else showLogin()}
async function login(e){e.preventDefault();if(!supabaseClient)return showLogin("supabaseClient ainda não configurado. Consulte o README.");$("login-message").textContent="";const {error}=await supabaseClient.auth.signInWithPassword({email:$("login-email").value,password:$("login-password").value});if(error){$("login-message").textContent=error.message;return}const {data:{user}}=await supabaseClient.auth.getUser();showApp(user.email);await loadData()}
async function logout(){if(supabaseClient)await supabaseClient.auth.signOut();showLogin()}
async function loadData(){
  const [cr,st]=await Promise.all([supabaseClient.from("student_courses").select("*").order("name"),supabaseClient.from("student_records").select("*,student_courses(name)").order("name")]);
  if(cr.error||st.error){toast("Erro ao carregar dados: "+(cr.error||st.error).message);return}
  allCourses=cr.data||[];allStudents=(st.data||[]).map(s=>({...s,course_name:s.student_courses?.name||""}));
  renderDashboard();populateCourseFilters();renderStudents();renderCourses();
}
function go(view){document.querySelectorAll(".view").forEach(x=>x.classList.add("hidden"));$("view-"+view).classList.remove("hidden");document.querySelectorAll(".nav-link").forEach(x=>x.classList.toggle("active",x.dataset.view===view));$("page-title").textContent=({dashboard:"Visão geral",students:"Alunos",courses:"Cursos",imports:"Importar Excel"})[view]}
function renderDashboard(){
  $("stat-total").textContent=allStudents.length;$("stat-courses").textContent=allCourses.length;
  const present=allStudents.filter(s=>s.present===true).length;$("stat-present").textContent=present;$("stat-pending").textContent=allStudents.length-present;
  const counts=allCourses.map(c=>({name:c.name,count:allStudents.filter(s=>s.course_id===c.id).length})).sort((a,b)=>b.count-a.count);
  const max=Math.max(1,...counts.map(x=>x.count));
  $("course-bars").innerHTML=counts.length?counts.map(c=>`<div class="bar-row"><span>${esc(c.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${c.count/max*100}%"></div></div><b>${c.count}</b></div>`).join(""):'<p class="muted">Nenhum curso cadastrado.</p>';
  $("recent-table").innerHTML=allStudents.slice().sort((a,b)=>new Date(b.updated_at||b.created_at)-new Date(a.updated_at||a.created_at)).slice(0,7).map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.enrollment_number||"—")}</td><td>${esc(s.course_name)}</td><td><span class="badge ${statusClass(s.status)}">${esc(s.status||"—")}</span></td></tr>`).join("");
}
function populateCourseFilters(){
  const opts=allCourses.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
  $("course-filter").innerHTML='<option value="">Todos os cursos</option>'+opts;
  $("f-course").innerHTML='<option value="">Selecione</option>'+opts;
}
function applyFilters(){
  const q=$("student-search").value.toLocaleLowerCase("pt-BR"), course=$("course-filter").value, status=$("status-filter").value, presence=$("presence-filter").value;
  filtered=allStudents.filter(s=>(!q||[s.name,s.enrollment_number,s.ra,s.email,s.phone].some(v=>String(v||"").toLocaleLowerCase("pt-BR").includes(q)))&&(!course||s.course_id===course)&&(!status||s.status===status)&&(!presence||(presence==="true"?s.present===true:s.present!==true)));
  currentPage=1;renderStudents();
}
function renderStudents(){
  if(!$("students-table"))return;
  const start=(currentPage-1)*pageSize, rows=filtered.slice(start,start+pageSize);
  $("students-table").innerHTML=rows.map(s=>`<tr><td><strong>${esc(s.name)}</strong><br><small class="muted">${esc(s.email||"")}</small></td><td>${esc(s.enrollment_number||"—")}<br><small class="muted">${esc(s.ra||"")}</small></td><td>${esc(s.course_name)}</td><td><span class="badge ${statusClass(s.status)}">${esc(s.status||"—")}</span></td><td><button class="text-button" data-presence="${s.id}">${s.present===true?"Presente":"Marcar presença"}</button></td><td><button class="row-action" data-edit="${s.id}">Editar</button></td></tr>`).join("")||'<tr><td colspan="6">Nenhum aluno encontrado.</td></tr>';
  $("results-count").textContent=`${filtered.length} registros`;$("page-indicator").textContent=`${currentPage} / ${Math.max(1,Math.ceil(filtered.length/pageSize))}`;
  $("prev-page").disabled=currentPage<=1;$("next-page").disabled=currentPage>=Math.ceil(filtered.length/pageSize)||filtered.length===0;
}
function renderCourses(){
  $("courses-grid").innerHTML=allCourses.map(c=>`<button class="course-card" data-course="${c.id}"><strong>${esc(c.name)}</strong><span>${allStudents.filter(s=>s.course_id===c.id).length} alunos cadastrados</span></button>`).join("");
}
function openStudent(s=null){
  $("student-form").reset();$("student-form-message").textContent="";$("student-id").value=s?.id||"";
  $("dialog-title").textContent=s?"Editar aluno":"Novo aluno";$("delete-student").classList.toggle("hidden",!s);
  const fields={name:"f-name",enrollment_number:"f-enrollment",ra:"f-ra",status:"f-status",phone:"f-phone",email:"f-email",course_origin:"f-origin",sex:"f-sex",birth_date:"f-birth"};
  Object.entries(fields).forEach(([k,id])=>$(id).value=s?.[k]??"");
  $("f-course").value=s?.course_id||"";$("f-pcd").value=s?.pcd==null?"":String(s.pcd);$("f-present").value=s?.present==null?"":String(s.present);
  $("student-dialog").showModal();
}
async function saveStudent(e){
  e.preventDefault();const id=$("student-id").value;
  const record={name:$("f-name").value.trim(),enrollment_number:$("f-enrollment").value.trim()||null,ra:$("f-ra").value.trim()||null,course_id:$("f-course").value,status:$("f-status").value,phone:$("f-phone").value.trim()||null,email:$("f-email").value.trim()||null,course_origin:$("f-origin").value.trim()||null,sex:$("f-sex").value.trim()||null,birth_date:$("f-birth").value||null,pcd:$("f-pcd").value===""?null:$("f-pcd").value==="true",present:$("f-present").value===""?null:$("f-present").value==="true"};
  if(!record.course_id){$("student-form-message").textContent="Selecione um curso.";return}
  const query=id?supabaseClient.from("student_records").update(record).eq("id",id):supabaseClient.from("student_records").insert(record);
  const {error}=await query;if(error){$("student-form-message").textContent=error.message;return}
  $("student-dialog").close();toast("Cadastro salvo.");await loadData();
}
async function deleteStudent(){const id=$("student-id").value;if(!id||!confirm("Excluir este cadastro?"))return;const {error}=await supabaseClient.from("student_records").delete().eq("id",id);if(error){$("student-form-message").textContent=error.message;return}$("student-dialog").close();toast("Cadastro excluído.");await loadData()}
async function togglePresence(id){const s=allStudents.find(x=>x.id===id);const {error}=await supabaseClient.from("student_records").update({present:s.present!==true}).eq("id",id);if(error){toast(error.message);return}await loadData()}
function normalizeHeader(v){return String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function pick(row,keys){for(const k of keys){const found=Object.keys(row).find(x=>normalizeHeader(x)===normalizeHeader(k));if(found)return row[found]}return null}
function parseWorkbook(file){
  const reader=new FileReader();reader.onload=e=>{
    try{
      const book=XLSX.read(e.target.result,{type:"array"});const sheet=book.Sheets["BASE"]||book.Sheets[book.SheetNames[0]];
      const rows=XLSX.utils.sheet_to_json(sheet,{defval:""});importRows=rows.map(r=>({enrollment_number:String(pick(r,["N° Inscrição","N Inscrição","Inscrição"])||"").trim(),name:String(pick(r,["Nome"])||"").trim(),university:String(pick(r,["Universidade"])||"").trim(),course:String(pick(r,["Curso"])||"").trim(),status:String(pick(r,["Situação","Situacao"])||"").trim(),phone:String(pick(r,["Telefone"])||"").trim(),email:String(pick(r,["E-mail","Email"])||"").trim()})).filter(r=>r.name&&r.course);
      $("import-preview").classList.remove("hidden");$("import-preview").innerHTML=`<strong>${importRows.length} registros identificados</strong><p>${esc(importRows.slice(0,4).map(r=>r.name+" — "+r.course).join(" · "))}${importRows.length>4?" ...":""}</p><small>Aba utilizada: ${book.Sheets["BASE"]?"BASE":esc(book.SheetNames[0])}</small>`;
      $("run-import").disabled=importRows.length===0;$("import-message").textContent="";
    }catch(err){$("import-message").textContent="Não foi possível ler a planilha: "+err.message}
  };reader.readAsArrayBuffer(file)
}
async function runImport(){
  if(!importRows.length)return;$("run-import").disabled=true;$("import-message").textContent="Preparando importação...";
  const courseMap=new Map(allCourses.map(c=>[normalizeHeader(c.name),c.id]));
  const unique=[...new Set(importRows.map(r=>r.course))];
  for(const name of unique){if(!courseMap.has(normalizeHeader(name))){const {data,error}=await supabaseClient.from("student_courses").insert({name}).select().single();if(error){$("import-message").textContent=error.message;$("run-import").disabled=false;return}courseMap.set(normalizeHeader(name),data.id)}}
  const payload=importRows.map(r=>({enrollment_number:r.enrollment_number||null,name:r.name,university:r.university||null,course_id:courseMap.get(normalizeHeader(r.course)),status:r.status||"Apto",phone:r.phone||null,email:r.email||null}));
  const upsert=$("update-existing").checked;
  const query=upsert?supabaseClient.from("student_records").upsert(payload,{onConflict:"enrollment_number"}):supabaseClient.from("student_records").insert(payload);
  const {error}=await query;if(error){$("import-message").textContent="Erro na importação: "+error.message;$("run-import").disabled=false;return}
  $("import-message").textContent=`Importação concluída: ${payload.length} registros enviados.`;importRows=[];$("xlsx-file").value="";$("import-preview").classList.add("hidden");await loadData();toast("Planilha importada.");
}
function bind(){
  $("login-form").addEventListener("submit",login);$("logout-button").addEventListener("click",logout);
  document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
  $("dashboard-import").addEventListener("click",()=>go("imports"));$("new-student").addEventListener("click",()=>openStudent());
  $("close-dialog").addEventListener("click",()=>$("student-dialog").close());$("cancel-dialog").addEventListener("click",()=>$("student-dialog").close());
  $("student-form").addEventListener("submit",saveStudent);$("delete-student").addEventListener("click",deleteStudent);
  ["student-search","course-filter","status-filter","presence-filter"].forEach(id=>$(id).addEventListener("input",applyFilters));
  $("students-table").addEventListener("click",e=>{const edit=e.target.dataset.edit,pres=e.target.dataset.presence;if(edit)openStudent(allStudents.find(s=>s.id===edit));if(pres)togglePresence(pres)});
  $("courses-grid").addEventListener("click",e=>{const b=e.target.closest("[data-course]");if(b){$("course-filter").value=b.dataset.course;go("students");applyFilters()}});
  $("prev-page").addEventListener("click",()=>{currentPage=Math.max(1,currentPage-1);renderStudents()});$("next-page").addEventListener("click",()=>{currentPage++;renderStudents()});
  $("xlsx-file").addEventListener("change",e=>{if(e.target.files[0])parseWorkbook(e.target.files[0])});$("run-import").addEventListener("click",runImport);
}
bind();currentSession();
