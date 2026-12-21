/**
 * Build the three Excel decision reports from notebook exports.
 * Run node books.mjs [parent-directory] with @oai/artifact-tool installed.
 * Optional environment variables: NODE_PATH, PYTHON, REPORT_QA_DIR, SHEET_SKILL.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { Workbook, SpreadsheetFile, FileBlob } = require("@oai/artifact-tool");
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || ".");
const py = process.env.PYTHON || "python";
const qa = process.env.REPORT_QA_DIR;
const skill = process.env.SHEET_SKILL;
const font = "Helvetica Neue";
const navy = "#233B50", ocean = "#336B87", ink = "#182D3D";
const grey = "#F2F2F2", light = "#E3EEF2", line = "#B5CCD5";
const N = "#,##0", rate = "0.0000%", pct = "0.00%", num = "0.0000";
const pts = '0.0000;-0.0000;0.0000';
const col = "BCDEFG";
const cases = {
    "01-criteo": {
        title: "Criteo ad assignment and conversion",
        names: ["Control", "Assigned"], event: "Conversions", group: "Assigned",
        src: "Criteo, Uplift Modeling Dataset v2.1, Diemert et al.",
        estimate: "Assigned minus control",
        evidence: "Pooled experiment sample. Assignment is the comparison, regardless of whether a user saw an ad.",
        allocation: "The published 85% share is rounded. This check cannot verify the planned split within each experiment.",
        cue: "Check ad costs", keep: "Hold ad expansion", action: "Re-estimate incremental profit in a local holdout with measured ad costs and conversion margins.",
        reason: "The interval clears the floor. Sampling and missing spend data limit the business case.",
        explanation: "A person who saw an ad may have been more likely to buy anyway. Assignment avoids that selection step.",
        cuped: "The feature timing is unverified. Treat adjustment as a sensitivity analysis.",
        split: "The random holdout cannot test whether conversion rates will persist over time.",
    },
    "02-ecommerce": {
        title: "Landing page conversion",
        names: ["Old page", "New page"], event: "Conversions", group: "New page",
        src: "Kaggle, A/B testing, zhangluyuan, ab_data.csv",
        estimate: "New page minus old page",
        evidence: "One record per user, using the earliest page that matched the assigned group.",
        allocation: "The 50% assignment share is an assumption. A balanced sample cannot rule out errors in page delivery.",
        cue: "Retest the new page", keep: "Keep the old page", action: "Fix assignment logging and compare the gain required to cover migration costs with the next test interval.",
        reason: "The interval clears the floor. Verify assignment quality and migration costs before rollout.",
        explanation: "An interval that includes zero leaves both a small loss and a small improvement plausible.",
        cuped: "Time of visit is a proxy. Its timing relative to assignment is uncertain.",
        split: "Models using hour and weekday competed against a constant forecast. Validation favored the simpler model.",
    },
    "03-bank": {
        title: "Bank contact channels and deposit subscriptions",
        names: ["Telephone", "Cellular"], event: "Subscriptions", group: "Cellular",
        src: "UCI, Bank Marketing, Moro, Cortez and Rita, bank-full.csv",
        estimate: "Cellular minus telephone", planned: "Call minus message",
        evidence: "The comparison covers campaign records with a known channel. People could appear more than once.",
        allocation: "The 50% share is illustrative. Channel choice was observational, so this is a mix check only.",
        cue: "Test the channel", keep: "Hold deployment", action: "Randomize clients by prior contact history and measure net value per client for each channel.",
        reason: "Both intervals clear the floor. Differences in customer mix may explain the gap.",
        explanation: "Cellular and telephone are observed call channels. The data contain no automated-message arm.",
        cuped: "Adjusting for customer history cannot remove unmeasured channel selection.",
        split: "Subscription rates changed sharply over time. Recalibrate on fresh campaigns before any targeting use.",
    }
};

function write(s, a, value, fmt) {
    const r = s.getRange(a);
    if (typeof value === "string" && value.startsWith("=")) r.formulas = [[value]];
    else { assert(value !== undefined && value !== null, "Missing " + s.name + "!" + a); r.values = [[value]]; }
    if (fmt) { r.setNumberFormat(fmt); r.format.horizontalAlignment = "right"; }
    return r;
}
function read(s, a) { return s.getRange(a).values[0][0]; }
function band(s, n, title) {
    const r = s.getRange("B"+n+":G"+n);
    write(s, "A"+n, "x").format.font = {name:font, size:10, color:"#B6C4CC"};
    write(s, "B"+n, title);
    r.format.fill = light;
    r.format.font = {name:font, color:navy, size:10, bold:true};
    r.format.borders = {preset:"outside", style:"thin", color:line};
    s.getRange("B"+(n+1)).format.rowHeight = 6;
}
function header(s, n, labels) {
    const r = s.getRange("B"+n+":G"+n);
    r.values = [labels];
    r.format.fill = grey;
    r.format.horizontalAlignment = "center";
    r.format.font = {name:font, size:10, bold:true, color:navy};
}
function row(s, n, values, formats=[]) {
    values.forEach((x,i)=>write(s, col[i]+n, x,formats[i]));
}
function note(s, n, msg, from="B") {
    const r=write(s,from+n,msg);
    r.format.font={name:font,size:10,italic:true,color:"#405D70"};
    r.format.horizontalAlignment="left";
}
function tagline(s,n,label,msg) {
    const r = write(s,"B"+n,label);
    r.format.font={name:font,size:10,bold:true,color:navy};
    write(s,"C"+n,msg).format.horizontalAlignment="left";
}
function base(s,title) {
    s.showGridLines = false;
    s.tabColor = s.name==="Decision" ? navy : ocean;
    const r=s.getRange("A2:G39");
    r.format.verticalAlignment="center";
    r.format.font={name:font,size:10,color:ink};
    r.format.rowHeight=14;
    s.getRange("A2").format.columnWidth=2.83203125;
    s.getRange("B2").format.columnWidthPx=235;
    s.getRange("C2:G2").format.columnWidthPx=142;
    s.getRange("B2:G2").format.borders={bottom:{style:"thin",color:line}};
    s.getRange("B2:G2").format.rowHeight=23;
    write(s,"B2",title).format.font={name:font,size:14,bold:true,color:navy};
    write(s,"B3",s.name).format.font={name:font,size:10,color:ocean,bold:true};
    s.getRange("B4").format.rowHeight=8;
}
function pvalue(s,a,p) {
    assert(Number.isFinite(p) && p>=0 && p<=1);
    if(p<1e-300) write(s,a,"<1E-300","General");
    else write(s,a,p,p<0.0001 ? "0.000E+00" : "0.0000");
}
function alertCell(s,a,formula) {
    s.getRange(a).conditionalFormats.addCustom(formula,{fill:"#FCE4DB",font:{color:"#922C28",bold:true}});
}

function evidence(s, cfg, d) {
    const {effect:e,srm:srm,cuped:c,model:m}=d;
    base(s,"Cohort integrity, adjustment and prediction");
    write(s,"B5",cfg.src).format.font={name:font,size:10,underline:"single",color:ocean};
    band(s,7,"Cohort counts and observed rates");
    header(s,9,["Group","Records",cfg.event,"Event rate","Share","SE (pts)"]);
    row(s,10,[cfg.names[0],e.n0,e.y0],[null,N,N]);
    row(s,11,[cfg.names[1],e.n1,e.y1],[null,N,N]);
    row(s,12,["Total","=SUM(C10:C11)","=SUM(D10:D11)"],[null,N,N]);
    for (const j of [10,11,12]){
        write(s,"E"+j,'=IFERROR(D'+j+'/C'+j+',"n.a.")',rate);
        if(j<12){
            write(s,"F"+j,'=IFERROR(C'+j+'/C$12,"n.a.")',pct);
            write(s,"G"+j,'=IFERROR(100*SQRT(E'+j+'*(1-E'+j+')/C'+j+'),"n.a.")',pts);
        }
    }
    write(s,"F12",'=SUM(F10:F11)',pct);
    const t=s.getRange("B12:F12");
    t.format.font={name:font,size:10,bold:true,color:navy};
    t.format.borders={top:{style:"thin",color:line}};
    note(s,13,cfg.evidence);
    band(s,15,"Sample ratio check against a reference split");
    header(s,17,["Group","Reference","Observed","Chi-square","p-value","Source rows"]);
    row(s,18,[cfg.group,srm.expected,"=F11",'=IFERROR(C12*(D18-C18)^2/(C18*(1-C18)),"n.a.")'],[null,pct,pct,srm.chi2<0.0001?"0.000E+00":"#,##0.0000"]);
    pvalue(s,"F18",srm.p);
    write(s,"G18",d.raw_n,N);
    note(s,19,cfg.allocation);
    row(s,20,["Rows outside the cohort","=G18-C12"],[null,N]);
    write(s,"E20","Count checks");
    write(s,"F20",'=IF(OR(COUNT(C10:D11)<>4,MIN(C10:C11)<=0,MIN(D10:D11)<0,D10>C10,D11>C11,C20<0),"Check counts","Complete")',"General");
    alertCell(s,"F20",'=F20="Check counts"');
    band(s,22,"CUPED variance reduction on the test sample");
    header(s,24,["Outcome","Test records","Raw gap (pts)","Adj. gap (pts)","Raw SE (pts)","Adj. SE (pts)"]);
    row(s,25,[c.outcome[0].toUpperCase()+c.outcome.slice(1),c.n,c.raw*100,c.adjusted*100,c.raw_se*100,c.adjusted_se*100],[null,N,pts,pts,pts,pts]);
    row(s,26,["Variance reduction",'=IFERROR(1-(G25/F25)^2,"n.a.")'],[null,"0.0000%"]);
    write(s,"E26","Covariate");
    write(s,"F26",c.feature);
    note(s,27,cfg.cuped);
    band(s,29,"Out-of-sample prediction of a positive outcome");
    header(s,31,["Selected model","Test AUC","Log loss","Constant loss","Training rate","Test rate"]);
    row(s,32,[m.selected,m.test_auc,m.test_log_loss,m.baseline_log_loss,m.train_prevalence,m.prevalence],
        [null,num,"0.00000","0.00000",rate,rate]);
    header(s,34,["Test diagnostics","Mean residual","Worst 1% loss","Set coverage","Both labels","Loss change"]);
    row(s,35,["90% conformal target",m.residual_mean,m.loss_es_99,m.conformal.coverage,m.conformal.both_rate,
        '=IFERROR(D32/E32-1,"n.a.")'],[null,rate,num,pct,pct,pct]);
    note(s,36,"Loss is lower for better predictions. Worst 1% loss averages the largest errors. Both labels means the set is inconclusive.");
    note(s,37,cfg.split);
    note(s,38,"A predictive model can estimate response risk. It cannot establish the gain caused by a treatment.");
}

function decision(s,cfg,d) {
    const {effect:e, plan:q}=d;
    base(s,cfg.title);
    band(s,5,"Recommendation");
    const lower=d.cluster ? 'MIN(F14,F36)' : 'F14';
    const upper=d.cluster ? 'MAX(G14,G36)' : 'G14';
    const a=write(s,"B7",'=IF(Evidence!F20<>"Complete","Check counts",IF(OR(COUNT(G17)=0,G17<0,G17>100),"Enter a floor",IF('+lower+'>G17,"'+cfg.cue+'",IF('+upper+'<=G17,"Deprioritize","'+cfg.keep+'"))))');
    a.format.horizontalAlignment="center";
    a.format.fill=navy;
    a.format.font={name:font,size:10,bold:true,color:"#FFFFFF"};
    const reason='=IF(B7="Check counts","Check the group sizes and event counts in Evidence.",IF(B7="Enter a floor","Set the minimum gain from 0 to 100 percentage points.",IF(B7="'+cfg.cue+'","'+cfg.reason+'",IF(B7="Deprioritize","The highest upper limit does not exceed the minimum gain.","The data leave uncertainty about whether the gain exceeds the floor."))))';
    write(s,"C7",reason).format.horizontalAlignment="left";
    alertCell(s,"B7",'=OR(B7="Check counts",B7="Enter a floor")');
    tagline(s,8,"Notebook recommendation",d.decision);
    tagline(s,9,"Study limit",d.caveat);
    band(s,11,"Observed difference and two-sided 95% confidence interval");
    header(s,13,["Comparison",cfg.names[0],cfg.names[1],"Gap (pts)","Lower (pts)","Upper (pts)"]);
    row(s,14,[cfg.estimate,"=Evidence!E10","=Evidence!E11",
        '=IFERROR(100*(D14-C14),"n.a.")',
        '=IFERROR(E14-NORMSINV(0.975)*C17,"n.a.")','=IFERROR(E14+NORMSINV(0.975)*C17,"n.a.")'],
        [null,rate,rate,pts,pts,pts]);
    s.getRange("E14:G14").format.font={name:font,size:10,bold:true,color:navy};
    header(s,16,["Inference","SE (pts)","p-value","Relative gap","Gap per 100,000","Min. gain (pts)"]);
    row(s,17,["Unpooled standard error",'=IFERROR(SQRT(Evidence!G10^2+Evidence!G11^2),"n.a.")'],[null,pts]);
    pvalue(s,"D17",e.p);
    write(s,"E17",'=IFERROR(D14/C14-1,"n.a.")',pct);
    write(s,"F17",'=IFERROR(E14*1000,"n.a.")',"#,##0.0");
    const input=write(s,"G17",0,pts);
    input.format.fill="#FFF2BF";
    input.format.font={name:font,size:10,color:"#124E91",bold:true};
    input.dataValidation={rule:{type:"decimal",operator:"between",formula1:0,formula2:100}};
    alertCell(s,"G17",'=OR(COUNT(G17)=0,G17<0,G17>100)');
    note(s,18,"Set the minimum gain in percentage points. Zero tests for any improvement. Profitability requires actual unit economics.");
    band(s,20,"Sample size for 80% power at a two-sided 5% significance level");
    header(s,22,["Planned test","Baseline rate","Target (pts)","Variant share","Required total","MDE (pts)"]);
    row(s,23,[cfg.planned || cfg.estimate,q.p0,q.delta*100,q.share,q.total_n,q.mde*100],[null,rate,pts,pct,N,pts]);
    note(s,24,"The target sets the required sample. MDE is the minimum detectable increase at the observed sample size and planned split.");
    if(q.weeks!==null && q.weeks!==undefined) {
        row(s,25,["Weeks at observed traffic",q.weeks],[null,"0.00"]);
        note(s,25,"Allow complete weeks and time for purchases to occur.","E");
    } else if (d.hurdle !== undefined) {
        row(s,25,["Illustrative break-even (pts)",100*d.hurdle],[null,pts]);
        note(s,25,"Applies only to the future call versus message test.","E");
    } else if (d.scenarios?.[0]?.break_even !== undefined) {
        row(s,25,["Break-even per person reached",d.scenarios[0].break_even],[null,'"USD "0.00']);
        note(s,25,"Assumes USD 50 per conversion and a valid Wald ratio.","E");
    }
    band(s,27,"Analyst rule and next step");
    tagline(s,29,"Above the floor",d.cluster ? "If both lower limits exceed the floor, validate the gain in a prospective test." :
        "If the lower limit exceeds the floor, validate the gain in a prospective test.");
    tagline(s,30,"At or below the floor","Deprioritize if the highest upper limit is at or below the floor. Otherwise keep current practice.");
    tagline(s,31,"Study design",cfg.explanation);
    tagline(s,32,"Next step",cfg.action);
    if (d.cluster) {
        band(s,33,"Sensitivity to dependence within days");
        header(s,35,["Grouping","Days","Gap (pts)","SE (pts)","Lower (pts)","Upper (pts)"]);
        row(s,36,[d.sensitivity?"Calendar day":"Campaign day",d.cluster.blocks,"=E14",100*d.cluster.se,
            100*d.cluster.lo,100*d.cluster.hi],[null,N,pts,pts,pts,pts]);
        note(s,37,"The main interval assumes independent records. The second 95% interval allows dependence within each day.");
    } else {
        band(s,33,"Exposure after assignment and secondary visit outcome");
        header(s,35,["Population","Exposed","Share exposed","Conversion rate","Wald ratio (pts)","Visit gap (pts)"]);
        row(s,36,["Assigned users",d.exposed_n,'=IFERROR(C36/Evidence!C11,"n.a.")',d.exposed_rate,
            '=IFERROR(E14/D36,"n.a.")',100*d.visit.diff],[null,N,rate,rate,pts,pts]);
        note(s,37,"Conversion here is among exposed users. The Wald ratio assumes assignment affects conversion only via exposure.");
        note(s,38,"The visit gap compares all assigned and control users. The primary interval assumes independent records.");
    }
    note(s,39,"The threshold changes the recommendation. The p-values and sensitivity estimates refer to the original study.");
}
function close(a,b,tol=1e-8) {
    assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),
           "Mismatch: "+a+" vs "+b);
}
function check(a,b,d) {
    const e=d.effect;
    close(read(a,"C14"),e.p0); close(read(a,"D14"),e.p1);
    close(read(a,"E14"),100*e.diff); close(read(a,"C17"),100*e.se);
    close(read(a,"F14"),100*e.lo); close(read(a,"G14"),100*e.hi);
    close(read(b,"C12"),e.n0+e.n1,0); close(read(b,"D12"),e.y0+e.y1,0);
    close(read(b,"E18"),d.srm.chi2); close(read(b,"C26"),d.cuped.reduction);
    assert.equal(read(b,"F20"),"Complete");
    if(d.cluster) close(read(a,"D36"),100*e.diff);
    else {close(read(a,"D36"),d.first_stage);close(read(a,"F36"),100*d.wald_sensitivity);}
}
async function simulate(output,d,cfg) {
    const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(output));
    const a=wb.worksheets.getItem("Decision"), b=wb.worksheets.getItem("Evidence");
    wb.recalculate();
    check(a,b,d);
    const first=read(a,"B7"), reason=read(a,"C7");
    const threshold=d.cluster ? Math.max(read(a,"G14"),read(a,"G36")) : read(a,"G14");
    assert(threshold>0 && threshold<100);
    const updates=[];
    const test=(floor,expected)=>{
        const range=a.getRange("G17");
        if(floor===null) range.clear({applyTo:"contents"});
        else range.values=[[floor]];
        wb.recalculate();
        const current=read(a,"B7"), why=read(a,"C7");
        updates.push([floor,current,why]);
        assert.equal(current,expected);
        assert(why && (current===first || why!==reason));
        close(read(a,"E14"),d.effect.diff*100);
    };
    const low=d.cluster ? Math.min(read(a,"F14"),read(a,"F36")) : read(a,"F14");
    if(low>0) test(low,cfg.keep);
    test(threshold,"Deprioritize");
    test(null,"Enter a floor");
    test(0,first);
    assert.equal(read(a,"C7"),reason);
    b.getRange("D10").clear({applyTo:"contents"});
    wb.recalculate();
    assert.equal(read(a,"B7"),"Check counts");
    b.getRange("D10").values=[[d.effect.y0]];
    wb.recalculate();
    assert.equal(read(a,"B7"),first);
    if(qa) console.log("Boundary, missing floor, restored",updates.map(x=>x[1]));
}
function postprocess(output,d) {
    execFileSync(py,[path.join(here,"booklink.py"),output,d.source]);
    if(!skill)return;
    // POSIX-only file mode preservation does not apply to new Windows files.
    const win = process.platform === "win32" ? ["-c",
        "import os,runpy,sys;os.fchmod=getattr(os,'fchmod',lambda *a:None);sys.argv.pop(0);sys.path.insert(0,os.path.dirname(sys.argv[0]));runpy.run_path(sys.argv[0],run_name='__main__')"] : [];
    const call=(tool,options)=>execFileSync(py,[...win,path.join(skill,"container_tools",tool+".py"),output,...options],{stdio:"inherit"});
    const fmt=["--middle","--print-output","Decision","--print-output","Evidence"];
    call("set_default_font",fmt);
    call("check_style",[...fmt,"--gutter","Decision!A","--gutter","Evidence!A","--title","Decision!B2:G2",
        "--title","Evidence!B2:G2","--decision-range","Decision!B7:G17","--center-value","Decision!B7",
        ...["Decision!B13:G13","Decision!B16:G16","Decision!B22:G22","Decision!B35:G35","Evidence!B9:G9","Evidence!B17:G17",
            "Evidence!B24:G24","Evidence!B31:G31","Evidence!B34:G34"].flatMap(x=>["--neutral-header",x])]);
    call("check_formulas",["--direct-link","Decision!C14:D14","--direct-link","Evidence!D18",...(d.cluster?["--direct-link","Decision!D36"]:[]),"--subtotal","Evidence!C12:D12",
        "--subtotal","Evidence!F12","--business-rule","Decision!B7",
        "A missing minimum gain cannot be treated as a specified zero threshold."]);
    call("check_worksheet_order",[]);
}
async function build(key,cfg) {
    const dir=path.join(root,key);
    const d=JSON.parse(await fs.readFile(path.join(dir,"results.json"),"utf8"));
    const wb=Workbook.create();
    const a=wb.worksheets.add("Decision"), b=wb.worksheets.add("Evidence");
    evidence(b,cfg,d); decision(a,cfg,d);
    wb.recalculate();
    check(a,b,d);
    const evidenceTrace=await wb.inspect({kind:"table",range:"Decision!B7:G17",include:"values,formulas",tableMaxRows:11,tableMaxCols:6});
    const errors=await wb.inspect({kind:"match",searchTerm:"#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",options:{useRegex:true,maxResults:40}});
    assert(!/#(?:REF!|DIV\/0!|VALUE!|NAME\?|N\/A|NUM!|NULL!|SPILL!|CALC!)/.test(errors.ndjson),errors.ndjson);
    if(qa) {
        await fs.mkdir(qa,{recursive:true});
        await fs.writeFile(path.join(qa,key+"-trace.txt"),evidenceTrace.ndjson+"\n"+errors.ndjson);
        for(const s of [a,b]){
            const preview=await wb.render({sheetName:s.name,range:"A1:H40",scale:1,format:"png"});
            await fs.writeFile(path.join(qa,key+"-"+s.name+".png"),new Uint8Array(await preview.arrayBuffer()));
        }
    }
    const output=path.join(dir,"Results.xlsx");
    const xlsx=await SpreadsheetFile.exportXlsx(wb);
    const staging=await fs.mkdtemp(path.join(dir,".excel-"));
    try {
        const temp=path.join(staging,"Results.xlsx");
        await xlsx.save(temp);
        await fs.rename(temp,output);
    } finally {
        await fs.rm(path.join(staging,"Results.xlsx.inspect.ndjson"),{force:true});
        await fs.rmdir(staging);
    }
    postprocess(output,d);
    await simulate(output,d,cfg);
    console.log(key,read(a,"B7"),read(a,"E14"),"pts",read(b,"C12"),"records");
}
for(const [key,cfg] of Object.entries(cases)) {
    if(!process.argv[3] || process.argv[3]===key) await build(key,cfg);
}

