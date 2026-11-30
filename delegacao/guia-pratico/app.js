const form = document.querySelector("#delegation-form");
const panels = [...document.querySelectorAll(".step-panel")];
const tabs = [...document.querySelectorAll(".step-tabs [role=tab]")];
const progress = document.querySelector("#reading-progress");
const wizardProgress = document.querySelector("#wizard-progress");
const progressBar = document.querySelector(".wizard-progress");
const stepLabel = document.querySelector("#step-label");
const stepTitle = document.querySelector("#step-title");
const previousButton = document.querySelector("#prev-step");
const nextButton = document.querySelector("#next-step");
const wordButton = document.querySelector("#make-docx");
const status = document.querySelector("#form-status");
let currentStep = 0;

const fields = {
  task: "Atividade, tarefa ou projeto", purpose: "Por que isso importa agora?", result: "Resultado esperado",
  quality: "Critérios de uma entrega bem-feita", delegatee: "Pessoa responsável", backup: "Substituto ou apoio",
  strengths: "Conhecimentos e experiência", development: "Competência a desenvolver", capacity: "Ajustes de carga e prioridade",
  authority: "Nível de autonomia", decisions: "Decisões sem consulta", approval: "Decisões com validação",
  nondelegable: "Limites que não podem ser transferidos", resources: "Recursos, dados, acessos e contatos",
  deadline: "Prazo e primeiro passo", checkpoints: "Marcos e evidências", escalation: "Sinais para pedir ajuda ou escalar",
  support: "Apoio do gestor", agreementDate: "Data do acordo", reviewDate: "Data da revisão",
  success: "Como reconhecer o sucesso", notes: "Observações para a conversa"
};

function value(name) {
  if (name === "authority") {
    const selected = form.querySelector('input[name="authority"]:checked');
    if (!selected) return "A combinar";
    const options = {1:"1 · Levante dados. O gestor decide com base nas informações.",2:"2 · Compare alternativas e critérios.",3:"3 · Recomende uma proposta para validação.",4:"4 · Decida e avise antes de executar.",5:"5 · Decida e execute; informe depois."};
    return options[selected.value];
  }
  const control = form.elements.namedItem(name);
  return control ? control.value.trim() : "";
}

function renderPreview() {
  const container = document.querySelector("#preview-content");
  container.replaceChildren();
  const groups = [
    ["1. Trabalho e resultado", ["task", "purpose", "result", "quality"]],
    ["2. Pessoa e desenvolvimento", ["delegatee", "backup", "strengths", "development", "capacity"]],
    ["3. Autonomia e limites", ["authority", "decisions", "approval", "nondelegable"]],
    ["4. Recursos e acompanhamento", ["resources", "deadline", "checkpoints", "escalation", "support"]],
    ["5. Acordo e revisão", ["agreementDate", "reviewDate", "success", "notes"]]
  ];
  groups.forEach(([heading, names]) => {
    const section = document.createElement("section");
    section.className = "preview-section";
    const title = document.createElement("h4");
    title.textContent = heading;
    section.append(title);
    names.forEach((name) => {
      const p = document.createElement("p");
      const strong = document.createElement("strong");
      strong.textContent = `${fields[name]}: `;
      const content = value(name) || "A combinar";
      p.append(strong, document.createTextNode(content));
      section.append(p);
    });
    container.append(section);
  });
}

function showStep(index, focusPanel = false) {
  currentStep = Math.max(0, Math.min(index, panels.length - 1));
  panels.forEach((panel, i) => {
    panel.hidden = i !== currentStep;
    tabs[i].setAttribute("aria-selected", String(i === currentStep));
    tabs[i].tabIndex = i === currentStep ? 0 : -1;
  });
  const number = currentStep + 1;
  stepLabel.textContent = `Etapa ${number} de ${panels.length}`;
  stepTitle.textContent = panels[currentStep].dataset.title;
  wizardProgress.style.width = `${(number / panels.length) * 100}%`;
  progressBar.setAttribute("aria-valuenow", String(number));
  previousButton.disabled = currentStep === 0;
  nextButton.hidden = currentStep === panels.length - 1;
  wordButton.hidden = currentStep !== panels.length - 1;
  status.textContent = currentStep === panels.length - 1
    ? "Revise o resumo e gere seu documento editável."
    : "Você pode preencher e voltar para ajustar as respostas.";
  if (focusPanel) panels[currentStep].querySelector("h3")?.focus({preventScroll:true});
}

function validateCurrentStep() {
  const required = panels[currentStep].querySelectorAll("[required]");
  for (const input of required) {
    if (!input.checkValidity()) {
      input.reportValidity();
      input.focus();
      return false;
    }
  }
  return true;
}

tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => {
    if (i > currentStep && !validateCurrentStep()) return;
    showStep(i);
  });
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let target = currentStep;
    if (event.key === "ArrowLeft") target = (currentStep + tabs.length - 1) % tabs.length;
    if (event.key === "ArrowRight") target = (currentStep + 1) % tabs.length;
    if (event.key === "Home") target = 0;
    if (event.key === "End") target = tabs.length - 1;
    showStep(target);
    tabs[target].focus();
  });
});
previousButton.addEventListener("click", () => showStep(currentStep - 1));
nextButton.addEventListener("click", () => {
  if (validateCurrentStep()) {
    showStep(currentStep + 1);
    document.querySelector("#roteiro").scrollIntoView({behavior:"smooth", block:"start"});
  }
});
form.addEventListener("input", renderPreview);
form.addEventListener("change", renderPreview);

function escapeXml(value) { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c])); }
function run(text,bold=false,color="18313E") { return `<w:r><w:rPr>${bold?"<w:b/>":""}<w:color w:val="${color}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`; }
function para(content,style="Normal",align="left") { return `<w:p><w:pPr><w:pStyle w:val="${style}"/><w:jc w:val="${align}"/></w:pPr>${content}</w:p>`; }
function crc32(bytes) { let c=0xffffffff; for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^(0xedb88320&-(c&1));} return (c^0xffffffff)>>>0; }
function zipStore(entries) {
  const enc=new TextEncoder(), local=[], directory=[]; let offset=0;
  const u16=(v,o,n)=>v.setUint16(o,n,true),u32=(v,o,n)=>v.setUint32(o,n>>>0,true);
  for(const [name,text] of entries){
    const filename=enc.encode(name),data=enc.encode(text),crc=crc32(data),file=new Uint8Array(30+filename.length+data.length),f=new DataView(file.buffer);
    u32(f,0,0x04034b50);u16(f,4,20);u16(f,6,0x0800);u16(f,8,0);u16(f,10,0);u16(f,12,0);u32(f,14,crc);u32(f,18,data.length);u32(f,22,data.length);u16(f,26,filename.length);u16(f,28,0);file.set(filename,30);file.set(data,30+filename.length);local.push(file);
    const dir=new Uint8Array(46+filename.length),d=new DataView(dir.buffer);u32(d,0,0x02014b50);u16(d,4,20);u16(d,6,20);u16(d,8,0x0800);u16(d,10,0);u16(d,12,0);u16(d,14,0);u32(d,16,crc);u32(d,20,data.length);u32(d,24,data.length);u16(d,28,filename.length);u16(d,30,0);u16(d,32,0);u16(d,34,0);u16(d,36,0);u32(d,38,0);u32(d,42,offset);dir.set(filename,46);directory.push(dir);offset+=file.length;
  }
  const dirSize=directory.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);u32(e,0,0x06054b50);u16(e,4,0);u16(e,6,0);u16(e,8,entries.length);u16(e,10,entries.length);u32(e,12,dirSize);u32(e,16,offset);u16(e,20,0);
  return new Blob([...local,...directory,end],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}
function buildDocx() {
  const content=[];
  content.push(para(run("FAROL GERENCIAL · GESTÃO NA PRÁTICA",true,"617844"),"Subtitle","center"));
  content.push(para(run("PLANO DE DELEGAÇÃO",true,"004F70"),"Title","center"));
  content.push(para(run("Guia prático · Roteiro para conversa e acompanhamento"),"Subtitle","center"));
  content.push(para(run("Orientação: ",true)+run("revise este plano com a pessoa responsável. Complete os itens ‘A combinar’ e ajuste limites, recursos e prazos à realidade da unidade.")));
  const groups=[["1. Trabalho e resultado",["task","purpose","result","quality"]],["2. Pessoa e desenvolvimento",["delegatee","backup","strengths","development","capacity"]],["3. Autonomia e limites",["authority","decisions","approval","nondelegable"]],["4. Recursos e acompanhamento",["resources","deadline","checkpoints","escalation","support"]],["5. Acordo e revisão",["agreementDate","reviewDate","success","notes"]]];
  groups.forEach(([heading,names])=>{content.push(para(run(heading,true,"00638F"),"Heading1"));names.forEach(n=>content.push(para(run(`${fields[n]}: `,true,"00638F")+run(value(n)||"A combinar"))))});
  content.push(para(run("Lembrete: ",true,"617844")+run("delegar a execução não elimina a responsabilidade gerencial. Combine como acompanhar o risco sem retomar a tarefa a cada dificuldade.")));
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${content.join("")}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900"/></w:sectPr></w:body></w:document>`;
  const types=`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
  const rels=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const docRels=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const styles=`<?xml version="1.0" encoding="UTF-8"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="22"/><w:color w:val="18313E"/></w:rPr><w:pPr><w:spacing w:after="140"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:b/><w:sz w:val="40"/><w:color w:val="004F70"/></w:rPr><w:pPr><w:jc w:val="center"/><w:spacing w:after="180"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:rPr><w:sz w:val="20"/><w:color w:val="617844"/></w:rPr><w:pPr><w:jc w:val="center"/><w:spacing w:after="150"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:sz w:val="30"/><w:color w:val="00638F"/></w:rPr><w:pPr><w:keepNext/><w:spacing w:before="260" w:after="120"/></w:pPr></w:style></w:styles>`;
  return zipStore([["[Content_Types].xml",types],["_rels/.rels",rels],["word/document.xml",doc],["word/_rels/document.xml.rels",docRels],["word/styles.xml",styles]]);
}
wordButton.addEventListener("click",()=>{
  if(!value("task")){showStep(0);form.elements.namedItem("task").focus();status.textContent="Informe a atividade antes de gerar o plano.";return;}
  wordButton.disabled=true;wordButton.textContent="Preparando documento…";
  try{const href=URL.createObjectURL(buildDocx()),anchor=document.createElement("a");anchor.href=href;anchor.download="Farol-Gerencial-Plano-de-Delegacao.docx";anchor.click();setTimeout(()=>URL.revokeObjectURL(href),1500);status.textContent="Documento Word gerado. Revise o acordo com a pessoa responsável.";}
  catch(error){console.error("Falha ao gerar o DOCX",error);status.textContent="Não foi possível gerar o Word agora. Tente novamente.";}
  finally{wordButton.disabled=false;wordButton.innerHTML='Baixar plano em Word <span aria-hidden="true">↓</span>';}
});

const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".chapter-nav");
menuButton.addEventListener("click",()=>{
  const open=menuButton.getAttribute("aria-expanded")==="true";
  menuButton.setAttribute("aria-expanded",String(!open));
  nav.classList.toggle("open",!open);
});
nav.addEventListener("click",(event)=>{
  if(event.target.matches("a")){
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded","false");
  }
});
const backToTop=document.querySelector("#back-to-top");
function updateScrollUI(){
  const root=document.documentElement;
  const max=root.scrollHeight-root.clientHeight;
  progress.style.width=`${max>0?root.scrollTop/max*100:0}%`;
  backToTop.classList.toggle("show",root.scrollTop>700);
}
document.addEventListener("scroll",updateScrollUI,{passive:true});
backToTop.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
showStep(0);
renderPreview();
