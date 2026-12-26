
document.addEventListener("DOMContentLoaded", function () {

    const $ = (id) => document.getElementById(id);

    // All department data comes from the authenticated backend.
    const API = window.CivicFixAPI;
    let department = {name:"Loading…",role:"Department Staff",email:""};
    let tasks = [], notifications = [], activities = [];
    let busy = false, loaded = false, dialogVersion = 0;
    const group = {
        ASSIGNED:"assigned", IN_PROGRESS:"progress",
        COMPLETION_SUBMITTED:"approval", RESOLVED:"resolved", CLOSED:"resolved"
    };
    const day = value => typeof value === "string" ? value.slice(0,10) : "";
    const cleanStatus = value => String(value || "Unknown").toLowerCase()
        .replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
    const data = async path => (await API.get(path)).data;

    const notice = document.createElement("p");
    notice.className = "action-message";
    notice.setAttribute("role","status");
    document.querySelector("main").prepend(notice);
    function message(text) { notice.textContent = text; }

    function mapTask(record, history = []) {
        const ordered = [...history].sort((a,b) =>
            String(b.changedAt).localeCompare(String(a.changedAt)) || Number(b.id)-Number(a.id));
        const latest = ordered[0];
        const completion = ordered.find(h => h.newStatus === "COMPLETION_SUBMITTED");
        const resolved = ordered.find(h => h.newStatus === "RESOLVED");
        const assigned = ordered.find(h => h.newStatus === "ASSIGNED");
        const returned = latest?.oldStatus === "COMPLETION_SUBMITTED" &&
            latest?.newStatus === "IN_PROGRESS" && record.status === "IN_PROGRESS";
        return {
            id:record.id, title:record.title, category:record.categoryName,
            location:record.address, description:record.description,
            priority:String(record.priority || "unassessed").toLowerCase(),
            backendStatus:record.status, status:returned ? "rework" : (group[record.status] || "unknown"),
            assignedDate:day(assigned?.changedAt),
            lastUpdate:day(latest?.changedAt || record.updatedAt),
            completionDate:day(completion?.changedAt), resolvedDate:day(resolved?.changedAt),
            update:latest?.remarks || (latest ? cleanStatus(latest.newStatus) : "No recorded updates."),
            completionNotes:completion?.remarks || "",
            returnReason:returned ? latest.remarks : "", history:ordered
        };
    }

    async function loadDashboard() {
        message("Loading assigned complaints…");
        try {
            const [records, alerts] = await Promise.all([
                data("/complaints/department"),data("/notifications")
            ]);
            const histories = await Promise.all(records.map(r => data("/complaints/" + r.id + "/history")));
            tasks = records.map((r,i)=>mapTask(r,histories[i]));
            notifications = alerts.map(n=>({
                id:n.id,title:n.title,message:n.message,
                date:day(n.createdAt),icon:"bell",read:n.isRead
            }));
            activities = tasks.flatMap(t=>t.history.map(h=>({
                title: h.oldStatus === h.newStatus ? "Progress updated" : cleanStatus(h.newStatus),
                message:"#" + t.id + " — " + t.title + (h.remarks ? ": "+h.remarks : ""),
                date:day(h.changedAt),time:h.changedAt,icon:"history"
            }))).sort((a,b)=>String(b.time).localeCompare(String(a.time)));
            loaded = true;
            refreshDashboard();
            message("");
            return true;
        } catch(error) {
            loaded = false;
            message("Unable to load department records: "+error.message+". Refresh to retry.");
            if(error.status===401) location.replace("login.html");
            return false;
        }
    }

    const statusLabels = {
        assigned: "Assigned",
        progress: "In progress",
        approval: "Awaiting approval",
        rework: "Returned",
        resolved: "Resolved",
        unknown: "Unknown"
    };

    const statusColors = {
        assigned: "#C49A45",
        progress: "#52748A",
        approval: "#9475AC",
        rework: "#B94B4B",
        resolved: "#007E68"
    };

    let selectedTask = null;
    let selectedEvidence = null;
    let evidencePreviewURL = null;
    let performanceChart = null;
    let currentSection = "overview";

    /* =========================================
       UTILITY FUNCTIONS
    ========================================= */

    function refreshIcons() {
        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }
    }

    function today() {
        const date = new Date();

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function formatDate(value) {

        if (!value) return "Not available";

        const date = new Date(value + "T00:00:00");

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function capitalize(value) {
        if (!value) return "";
        return value.charAt(0).toUpperCase() + value.slice(1);
    }

    function setText(id, value) {
        const element = $(id);

        if (element) {
            element.textContent = value;
        }
    }

    function createIcon(name) {
        const icon = document.createElement("i");
        icon.setAttribute("data-lucide", name);
        return icon;
    }

    /* =========================================
       DEPARTMENT DETAILS
    ========================================= */

    function displayDepartment() {

        setText("departmentName", department.name);
        setText("headerDepartment", department.name);

        $("settingsDepartment").value = department.name;
        $("settingsRole").value = department.role;
        $("settingsEmail").value = department.email;

        setText(
            "currentDate",
            new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            })
        );
    }

    /* =========================================
       STATISTICS
    ========================================= */

    function getStatistics() {

        return {
            total: tasks.length,

            assigned: tasks.filter(
                task => task.status === "assigned"
            ).length,

            progress: tasks.filter(
                task => task.status === "progress"
            ).length,

            approval: tasks.filter(
                task => task.status === "approval"
            ).length,

            rework: tasks.filter(
                task => task.status === "rework"
            ).length,

            resolved: tasks.filter(
                task => task.status === "resolved"
            ).length
        };
    }

    function displayStatistics() {

        const stats = getStatistics();

        setText("totalTasks", stats.total);
        setText("assignedTasks", stats.assigned);
        setText("progressTasks", stats.progress);
        setText("approvalTasks", stats.approval);
        setText("reworkTasks", stats.rework);
        setText("completedTasks", stats.resolved);

        setText("assignedCount", stats.assigned);

        $("assignedCount").hidden = stats.assigned === 0;

        const resolutionRate = stats.total
            ? Math.round((stats.resolved / stats.total) * 100)
            : 0;

        const approvalRate = stats.total
            ? Math.round((stats.approval / stats.total) * 100)
            : 0;

        setText("resolutionRate", resolutionRate + "%");

        setText(
            "activeWorkload",
            stats.assigned + stats.progress + stats.rework
        );

        setText("pendingApprovalRate", approvalRate + "%");
    }

    /* =========================================
       WORKLOAD DISTRIBUTION
    ========================================= */

    function displayWorkload() {

        const stats = getStatistics();

        const segments = [
            ["assignedSegment", stats.assigned, "Assigned"],
            ["progressSegment", stats.progress, "In progress"],
            ["approvalSegment", stats.approval, "Awaiting approval"],
            ["reworkSegment", stats.rework, "Returned"],
            ["resolvedSegment", stats.resolved, "Resolved"]
        ];

        segments.forEach(([id, count, label]) => {

            const percentage = stats.total
                ? (count / stats.total) * 100
                : 0;

            const element = $(id);

            element.style.width = percentage + "%";

            element.title =
                `${label}: ${count} (${Math.round(percentage)}%)`;
        });

        $("workloadTrack").setAttribute("role", "img");

        $("workloadTrack").setAttribute(
            "aria-label",
            segments.map(
                ([id, count, label]) => `${label}: ${count}`
            ).join(", ")
        );
    }

    /* =========================================
       TABLE COMPONENTS
    ========================================= */

    function createCell(value) {

        const cell = document.createElement("td");

        cell.textContent = value || "—";

        return cell;
    }

    function createStatusCell(status) {

        const cell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "status-badge " + status;
        badge.textContent = statusLabels[status];

        cell.appendChild(badge);

        return cell;
    }

    function createPriorityCell(priority) {

        const cell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "priority-badge " + priority;
        badge.textContent = capitalize(priority);

        cell.appendChild(badge);

        return cell;
    }

    function createActionCell(task) {

        const cell = document.createElement("td");
        const button = document.createElement("button");

        button.type = "button";
        button.className = "table-action";
        button.textContent = "View details";

        button.addEventListener("click", function () {
            openTask(task.id);
        });

        cell.appendChild(button);

        return cell;
    }

    function createTaskRow(task, section) {

        const row = document.createElement("tr");

        row.appendChild(createCell(task.id));
        row.appendChild(createCell(task.title));

        if (section === "overview") {

            row.appendChild(createCell(task.location));
            row.appendChild(createPriorityCell(task.priority));
            row.appendChild(createStatusCell(task.status));

        } else if (section === "assigned") {

            row.appendChild(createCell(task.location));
            row.appendChild(createPriorityCell(task.priority));
            row.appendChild(createCell(formatDate(task.assignedDate)));

        } else if (section === "progress") {

            row.appendChild(createPriorityCell(task.priority));
            row.appendChild(createCell(formatDate(task.lastUpdate)));

        } else if (section === "approval") {

            row.appendChild(
                createCell(formatDate(task.completionDate))
            );

            row.appendChild(createStatusCell(task.status));

        } else if (section === "rework") {

            row.appendChild(
                createCell(task.returnReason || "Additional work required.")
            );

        } else if (section === "completed") {

            row.appendChild(createCell(task.location));
            row.appendChild(createCell(formatDate(task.resolvedDate)));
        }

        row.appendChild(createActionCell(task));

        return row;
    }

    function renderTable(bodyId, emptyId, records, section) {

        const body = $(bodyId);

        body.replaceChildren();

        records.forEach(task => {
            body.appendChild(createTaskRow(task, section));
        });

        $(emptyId).hidden = records.length !== 0;
    }

    function displayTables() {

        renderTable(
            "attentionTableBody",
            "noAttentionTasks",
            tasks.filter(task =>
                ["assigned", "progress", "rework"].includes(task.status)
            ),
            "overview"
        );

        renderTable(
            "assignedTableBody",
            "noAssignedTasks",
            tasks.filter(task => task.status === "assigned"),
            "assigned"
        );

        renderTable(
            "progressTableBody",
            "noProgressTasks",
            tasks.filter(task => task.status === "progress"),
            "progress"
        );

        renderTable(
            "approvalTableBody",
            "noApprovalTasks",
            tasks.filter(task => task.status === "approval"),
            "approval"
        );

        renderTable(
            "reworkTableBody",
            "noReworkTasks",
            tasks.filter(task => task.status === "rework"),
            "rework"
        );

        renderTable(
            "completedTableBody",
            "noCompletedTasks",
            tasks.filter(task => task.status === "resolved"),
            "completed"
        );
    }

    /* =========================================
       ACTIVITY AND NOTIFICATIONS
    ========================================= */

    function createActivityItem(item, notification = false) {

        const wrapper = document.createElement("div");

        wrapper.className = notification
            ? "notification-item"
            : "activity-item";

        if (notification && !item.read) {
            wrapper.classList.add("unread");
        }

        const iconBox = document.createElement("div");

        iconBox.className = notification
            ? "notification-icon"
            : "activity-icon";

        iconBox.appendChild(createIcon(item.icon));

        const content = document.createElement("div");

        content.className = notification
            ? "notification-content"
            : "activity-content";

        const heading = document.createElement("h3");
        heading.textContent = item.title;

        const message = document.createElement("p");
        message.textContent = item.message;

        const date = document.createElement("time");
        date.textContent = formatDate(item.date);
        date.dateTime = item.date;

        content.append(heading, message, date);
        wrapper.append(iconBox, content);

        return wrapper;
    }

    function displayActivity() {

        const container = $("recentActivity");

        container.replaceChildren();

        if (!activities.length) container.textContent = "No recorded activity.";
        activities.slice(0, 5).forEach(item => {
            container.appendChild(createActivityItem(item));
        });
    }

    function displayNotifications() {

        const container = $("notificationList");

        container.replaceChildren();

        if (!notifications.length) container.textContent = "No notifications yet.";
        notifications.forEach(item => {

            container.appendChild(
                createActivityItem(item, true)
            );
        });

        const unread = notifications.filter(
            item => !item.read
        ).length;

        setText("notificationCount", unread);
    }

    $("markAllRead").addEventListener("click", async function () {
        if (!loaded || busy) return;
        const button = $("markAllRead");
        button.disabled = true;
        try {
            for (const item of notifications.filter(n=>!n.read)) {
                await API.patch("/notifications/"+item.id+"/read",{});
            }
            await loadDashboard();
        } catch(error) { message("Unable to mark notifications: "+error.message); }
        finally { button.disabled = false; }
    });

    /* =========================================
       PERFORMANCE CHART
    ========================================= */

    function displayPerformanceChart() {

        if (typeof Chart === "undefined") {

            console.error("Chart.js failed to load.");

            return;
        }

        if (performanceChart) {
            performanceChart.destroy();
        }

        const stats = getStatistics();

        performanceChart = new Chart(
            $("performanceChart"),
            {
                type: "bar",

                data: {
                    labels: [
                        "Assigned",
                        "In progress",
                        "Awaiting approval",
                        "Returned",
                        "Resolved"
                    ],

                    datasets: [{
                        label: "Tasks",

                        data: [
                            stats.assigned,
                            stats.progress,
                            stats.approval,
                            stats.rework,
                            stats.resolved
                        ],

                        backgroundColor: [
                            statusColors.assigned,
                            statusColors.progress,
                            statusColors.approval,
                            statusColors.rework,
                            statusColors.resolved
                        ],

                        borderRadius: 3,
                        maxBarThickness: 36
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",

                    plugins: {
                        legend: {
                            display: false
                        }
                    },

                    scales: {
                        x: {
                            beginAtZero: true,
                            ticks: {
                                precision: 0
                            }
                        },

                        y: {
                            grid: {
                                display: false
                            }
                        }
                    }
                }
            }
        );
    }

    /* =========================================
       SIDEBAR NAVIGATION
    ========================================= */

    function closeSidebar() {

        $("dashboardSidebar").classList.remove("open");

        $("menuToggle").setAttribute(
            "aria-expanded", "false"
        );
    }

    function showSection(sectionName) {

        const target = $(sectionName + "Section");

        if (!target) return;

        document.querySelectorAll(".dashboard-section")
            .forEach(section => {
                section.hidden = true;
            });

        target.hidden = false;

        document.querySelectorAll(".sidebar-link[data-section]")
            .forEach(button => {

                const active =
                    button.dataset.section === sectionName;

                button.classList.toggle("active", active);

                if (active) {
                    button.setAttribute("aria-current", "page");
                } else {
                    button.removeAttribute("aria-current");
                }
            });

        currentSection = sectionName;

        closeSidebar();

        window.scrollTo({
            top: 0,
            behavior: "instant"
        });

        if (sectionName === "performance") {
            displayPerformanceChart();
        }

        refreshIcons();
    }

    document.querySelectorAll(".sidebar-link[data-section]")
        .forEach(button => {

            button.addEventListener("click", function () {
                showSection(button.dataset.section);
            });
        });

    $("menuToggle").setAttribute("aria-expanded", "false");

    $("menuToggle").addEventListener("click", function () {

        const open = $("dashboardSidebar")
            .classList.toggle("open");

        $("menuToggle").setAttribute(
            "aria-expanded", String(open)
        );
    });

    document.addEventListener("click", function (event) {

        if (window.innerWidth > 900) return;

        if (
            !$("dashboardSidebar").contains(event.target) &&
            !$("menuToggle").contains(event.target)
        ) {
            closeSidebar();
        }
    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeSidebar();
        }
    });

    window.addEventListener("resize", function () {

        if (window.innerWidth > 900) {
            closeSidebar();
        }
    });

    $("notificationBtn").addEventListener("click", function () {
        showSection("notifications");
    });

    $("profileBtn").addEventListener("click", function () {
        showSection("settings");
    });

    $("viewAssignedBtn").addEventListener("click", function () {
        showSection("assigned");
    });

    /* =========================================
       TASK DETAILS DIALOG
    ========================================= */

    const dialog = $("taskDialog");
    const actionButtons = ["startWorkBtn","updateProgressBtn","submitCompletionBtn","resumeWorkBtn"];
    let uploadedForTask = false;

    function showImage(id, source) {
        const image = $(id);
        image.hidden = !source;
        if(source) image.src=source; else image.removeAttribute("src");
    }

    function showImages(id, images) {
        const image = $(id);
        const parent = image.parentElement;
        parent.querySelectorAll("[data-extra-evidence='"+id+"']").forEach(e=>e.remove());
        const sorted = [...images].sort((a,b)=>String(b.uploadedAt).localeCompare(String(a.uploadedAt)));
        const url = record => "/api/images/"+encodeURIComponent(record.id);
        showImage(id,sorted.length?url(sorted[0]):"");
        image.onerror = () => { image.hidden=true; setMessage("An evidence image could not be loaded."); };
        sorted.slice(1).forEach(record=>{
            const extra=document.createElement("img");
            extra.className=image.className;
            extra.alt=image.alt;
            extra.dataset.extraEvidence=id;
            extra.src=url(record);
            extra.onerror=()=>{extra.hidden=true;setMessage("An evidence image could not be loaded.");};
            parent.appendChild(extra);
        });
    }

    function clearEvidence() {
        selectedEvidence = null;
        $("completionEvidence").value="";
        if(evidencePreviewURL) URL.revokeObjectURL(evidencePreviewURL);
        evidencePreviewURL=null;
        showImage("evidencePreview","");
    }

    function setMessage(text, success=false) {
        const element=$("actionMessage");
        element.textContent=text;
        element.classList.toggle("success",success);
    }
    function setBusy(value) {
        busy=value;
        actionButtons.forEach(id=>{$(id).disabled=value;});
        $("closeDialog").disabled=value;
        $("completionEvidence").disabled=value;
    }

    async function openTask(id) {
        if(!loaded || busy || dialog.open) return;
        const version=++dialogVersion;
        selectedTask=null;
        uploadedForTask=false;
        clearEvidence();
        setMessage("");
        $("progressUpdate").value="";
        $("completionNotes").value="";
        actionButtons.forEach(id=>{$(id).hidden=true;});
        ["progressUpdateField","completionFields","returnReasonSection","completionDetailsSection"].forEach(id=>{$(id).hidden=true;});
        $("taskActionForm").hidden=false;
        ["dialogCategory","dialogLocation","dialogPriority","dialogStatus","dialogDescription","latestUpdate"].forEach(id=>setText(id,""));
        showImages("dialogImage",[]);
        showImages("submittedEvidence",[]);
        $("noEvidence").hidden=true;
        setText("dialogComplaintId",id);
        setText("dialogTitle","Loading complaint…");
        dialog.showModal();
        try {
            const [record,history,images]=await Promise.all([
                data("/complaints/"+id),data("/complaints/"+id+"/history"),data("/images/complaint/"+id)
            ]);
            if(version!==dialogVersion || !dialog.open) return;
            const task=mapTask(record,history);
            selectedTask=task;
            setText("dialogTitle",task.title);
            setText("dialogCategory",task.category);
            setText("dialogLocation",task.location);
            setText("dialogPriority",capitalize(task.priority));
            setText("dialogStatus",statusLabels[task.status] || cleanStatus(task.backendStatus));
            setText("dialogDescription",task.description);
            setText("latestUpdate",task.update);
            const issue=images.filter(i=>i.imageType==="ISSUE");
            const repair=images.filter(i=>i.imageType==="REPAIR");
            showImages("dialogImage",issue);
            $("noEvidence").hidden=issue.length>0;
            $("returnReasonSection").hidden=task.status!=="rework";
            setText("returnReason",task.returnReason||"Additional work requested.");
            $("completionDetailsSection").hidden=!(repair.length || ["approval","resolved"].includes(task.status));
            setText("submittedNotes",task.completionNotes||"No completion remarks recorded.");
            showImages("submittedEvidence",repair);

            $("startWorkBtn").hidden=task.status!=="assigned";
            $("progressUpdateField").hidden=task.status!=="progress";
            $("completionFields").hidden=task.status!=="progress";
            $("updateProgressBtn").hidden=task.status!=="progress";
            $("submitCompletionBtn").hidden=task.status!=="progress";
            $("resumeWorkBtn").hidden=task.status!=="rework";
            $("taskActionForm").hidden=["approval","resolved","unknown"].includes(task.status);
            refreshIcons();
        } catch(error) {
            if(version===dialogVersion && dialog.open) {
                setText("dialogTitle","Unable to load complaint");
                setMessage(error.message);
            }
        }
    }
    $("closeDialog").addEventListener("click",()=>{if(!busy)dialog.close();});
    dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
    dialog.addEventListener("close",()=>{dialogVersion++;clearEvidence();selectedTask=null;});
    $("taskActionForm").addEventListener("submit",e=>e.preventDefault());
    $("progressUpdate").maxLength=500;
    $("completionNotes").maxLength=500;
    $("completionEvidence").accept="image/jpeg,image/png";
    const fileHelp=$("completionEvidence").parentElement.querySelector("small");
    if(fileHelp) fileHelp.textContent="JPG or PNG. Maximum 5 MB.";
    $("completionEvidence").addEventListener("change",function() {
        const file=this.files[0];
        if(evidencePreviewURL) URL.revokeObjectURL(evidencePreviewURL);
        evidencePreviewURL=null;selectedEvidence=null;showImage("evidencePreview","");
        if(!file)return;
        if(!["image/jpeg","image/png"].includes(file.type)||file.size>5*1024*1024||!file.size) {
            this.value="";setMessage("Select a JPG or PNG image (maximum 5 MB).");return;
        }
        selectedEvidence=file;
        uploadedForTask=false;
        evidencePreviewURL=URL.createObjectURL(file);
        showImage("evidencePreview",evidencePreviewURL);
        setMessage("Completion evidence selected.",true);
    });

    async function updateTask(action) {
        if(!selectedTask||!loaded||busy)return;
        const task=selectedTask;
        const id=task.id;
        let status="IN_PROGRESS",remarks="",next="progress";
        if(action==="start"&&task.status==="assigned") remarks="Department staff started repair work.";
        else if(action==="resume"&&task.status==="rework") remarks="Department staff resumed repair work.";
        else if(action==="update"&&task.status==="progress") {
            remarks=$("progressUpdate").value.trim();
            if(!remarks)return setMessage("Enter a progress update.");
        } else if(action==="complete"&&task.status==="progress") {
            status="COMPLETION_SUBMITTED";next="approval";
            remarks=$("completionNotes").value.trim();
            if(!remarks)return setMessage("Enter completion notes.");
            if(!selectedEvidence&&!uploadedForTask)return setMessage("Select completion evidence.");
        } else return;
        if(remarks.length>500)return setMessage("Notes must not exceed 500 characters.");
        if(action!=="update"&&!confirm("Confirm this complaint action?"))return;
        setBusy(true);setMessage("Saving to the database…");
        try {
            if(action==="complete"&&!uploadedForTask) {
                const body=new FormData();
                body.append("file",selectedEvidence);
                await API.post("/images/complaint/"+id,body);
                uploadedForTask=true;
            }
            await API.patch("/complaints/"+id+"/status",{status,remarks});
            dialog.close();
            if(await loadDashboard()) {
                showSection(next);
                message(action==="complete"?"Repair submitted for administrator approval.":"Complaint updated successfully.");
            }
        } catch(error) {
            setMessage((uploadedForTask?"Evidence uploaded. ":"")+"Unable to save action: "+error.message+
                ". If the request completed on the server, refresh to see the latest status.");
        } finally {setBusy(false);}
    }
    [["startWorkBtn","start"],["updateProgressBtn","update"],
      ["submitCompletionBtn","complete"],["resumeWorkBtn","resume"]]
      .forEach(([id,action])=>$(id).addEventListener("click",()=>updateTask(action)));

    /* =========================================
       REFRESH DASHBOARD
    ========================================= */

    function refreshDashboard() {

        displayStatistics();
        displayWorkload();
        displayTables();
        displayActivity();
        displayNotifications();

        if (currentSection === "performance") {
            displayPerformanceChart();
        }

        refreshIcons();
    }

    /* =========================================
       INITIALIZATION
    ========================================= */

    async function initialise() {
        try {
            const user=(await API.me()).data;
            if(user.role!=="DEPARTMENT")return;
            if(!user.departmentId)throw new Error("No department assigned to this account.");
            const info=await data("/departments/"+user.departmentId);
            department={name:info.name,role:"Department Staff",email:user.email};
            displayDepartment();
            showSection("overview");
            await loadDashboard();
        } catch(error) {
            message("Unable to verify department account: "+error.message);
            if(error.status===401||error.status===403) location.replace("login.html");
        }
    }
    initialise();

});
