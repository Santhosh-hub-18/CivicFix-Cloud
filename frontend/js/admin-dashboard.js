/* =========================================
   CIVICFIX - ADMINISTRATOR DASHBOARD
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const $ = id => document.getElementById(id);

    // Real records loaded from the authenticated Spring Boot API.
    let departments = [];
    let complaints = [];
    let activityLogs = [];
    let users = [];
    let busy = false;
    let loaded = false;
    let dialogVersion = 0;

    const API = window.CivicFixAPI;
    const groups = {
        SUBMITTED: "submitted", UNDER_REVIEW: "submitted",
        VERIFIED: "submitted", ASSIGNED: "assigned",
        IN_PROGRESS: "progress", COMPLETION_SUBMITTED: "approval",
        RESOLVED: "resolved", CLOSED: "resolved", REJECTED: "rejected"
    };
    const statusName = value => String(value || "UNKNOWN")
        .toLowerCase().replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
    const day = value => typeof value === "string" ? value.slice(0, 10) : "";
    const getData = async path => (await API.get(path)).data;

    function mapComplaint(record) {
        return {
            id: record.id, title: record.title || "Untitled complaint",
            category: record.categoryName || "Uncategorized",
            location: record.address || "Not provided",
            description: record.description || "",
            department: record.departmentName || "",
            date: day(record.createdAt),
            backendStatus: record.status,
            status: groups[record.status] || "unknown",
            priority: String(record.priority || "unassessed").toLowerCase()
        };
    }

    function departmentIcon(name) {
        if (/road|traffic/i.test(name)) return "construction";
        if (/sanitation|waste|garbage/i.test(name)) return "trash-2";
        if (/electric|light/i.test(name)) return "lightbulb";
        if (/water/i.test(name)) return "droplets";
        if (/drain/i.test(name)) return "waves";
        if (/park/i.test(name)) return "trees";
        return "building-2";
    }

    const banner = createElement("p", "action-message");
    banner.setAttribute("role", "status");
    document.querySelector("main").prepend(banner);
    function notice(message) { banner.textContent = message; }

    async function loadDashboard() {
        notice("Loading live dashboard data…");
        try {
            const [records, allDepartments, logs, allUsers] = await Promise.all([
                getData("/complaints"), getData("/departments"),
                getData("/audit-logs"), getData("/users")
            ]);
            departments = allDepartments.map(d => ({ ...d, icon: departmentIcon(d.name) }));
            complaints = records.map(mapComplaint);
            activityLogs = logs.map(log => ({
                date: new Date(log.createdAt),
                action: statusName(log.action) + (log.details ? ": " + log.details : ""),
                userName: log.userName || "Unknown user",
                complaintId: [log.entityType, log.entityId].filter(v => v != null).join(" #")
            })).sort((a,b) => b.date - a.date);
            // Use recorded audit transitions rather than inventing resolution dates.
            for (const c of complaints) {
                const changes = logs.filter(l => l.entityType === "COMPLAINT" &&
                    String(l.entityId) === String(c.id) && l.action === "UPDATE_COMPLAINT_STATUS")
                    .sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)));
                c.completionDate = day(changes.find(l => / -> COMPLETION_SUBMITTED(?:\s|$)/.test(l.details || ""))?.createdAt);
                c.resolvedDate = day(changes.find(l => / -> RESOLVED(?:\s|$)/.test(l.details || ""))?.createdAt);
            }
            users = allUsers;
            loaded = true;
            populateDepartmentOptions();
            refreshDashboard();
            displayUsers();
            notice("");
            return true;
        } catch (error) {
            loaded = false;
            notice("Dashboard data could not be loaded: " + error.message + ". Refresh to retry.");
            if (error.status === 401) location.replace("login.html");
            return false;
        }
    }

    const statusLabels = {
        submitted: "Pending verification / assignment",
        assigned: "Assigned",
        progress: "In progress",
        approval: "Awaiting approval",
        resolved: "Resolved",
        rejected: "Rejected",
        unknown: "Unknown"
    };

    const priorityLabels = {
        low: "Low",
        medium: "Medium",
        high: "High",
        urgent: "Urgent",
        unassessed: "Not assessed"
    };

    const statusColors = {
        submitted: "#C49A45",
        assigned: "#7C98AA",
        progress: "#52748A",
        approval: "#9475AC",
        resolved: "#007E68",
        rejected: "#B94B4B",
        unknown: "#777777"
    };

    let selectedComplaint = null;
    let currentSection = "overview";

    const charts = {};


    /* =====================================
       HELPER FUNCTIONS
    ===================================== */

    function refreshIcons() {

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }

    }

    function setText(id, value) {

        const element = $(id);

        if (element) {
            element.textContent = value;
        }

    }

    function formatDate(date) {

        if (!date) return "Not available";

        const value = typeof date === "string"
            ? new Date(date + "T00:00:00")
            : date;

        return value.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    }

    function localDateKey(date = new Date()) {

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;

    }

    function createElement(tag, className, text) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;

    }

    function createIcon(name) {

        const icon = document.createElement("i");

        icon.setAttribute("data-lucide", name);
        icon.setAttribute("aria-hidden", "true");

        return icon;

    }

    function countStatus(status) {

        return complaints.filter(
            complaint => complaint.status === status
        ).length;

    }

    function sortComplaints(records) {

        return [...records].sort(
            (a, b) => b.date.localeCompare(a.date)
        );

    }


    /* =====================================
       DATE DISPLAY
    ===================================== */

    function displayDate() {

        setText(
            "currentDate",
            new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            })
        );

    }


    /* =====================================
       DASHBOARD STATISTICS
    ===================================== */

    function displayStatistics() {

        setText("totalComplaints", complaints.length);

        setText(
            "pendingComplaints",
            countStatus("submitted")
        );

        setText(
            "assignedComplaints",
            countStatus("assigned")
        );

        setText(
            "progressComplaints",
            countStatus("progress")
        );

        setText(
            "awaitingApproval",
            countStatus("approval")
        );

        setText(
            "resolvedComplaints",
            countStatus("resolved")
        );

        setText(
            "rejectedComplaints",
            countStatus("rejected")
        );

        setText(
            "activeDepartments",
            departments.filter(d => d.active).length
        );

        setText(
            "verificationCount",
            countStatus("submitted")
        );

        setText(
            "approvalCount",
            countStatus("approval")
        );

        const pendingActions =
            countStatus("submitted") +
            countStatus("approval");

        setText(
            "notificationCount",
            pendingActions
        );

        $("notificationCount").hidden =
            pendingActions === 0;

    }


    /* =====================================
       TABLE COMPONENTS
    ===================================== */

    function createStatusBadge(status, backendStatus) {

        return createElement(
            "span",
            `status-badge ${status}`,
            backendStatus ? statusName(backendStatus) : (statusLabels[status] || status)
        );

    }

    function createPriorityBadge(priority) {

        return createElement(
            "span",
            `priority-badge ${priority}`,
            priorityLabels[priority] || priority
        );

    }

    function createCell(row, value, className = "") {

        const cell = document.createElement("td");

        if (className) {
            cell.className = className;
        }

        if (value instanceof Node) {
            cell.appendChild(value);
        } else {
            cell.textContent = value;
        }

        row.appendChild(cell);

        return cell;

    }

    function createReviewButton(complaint) {

        let label = "View";

        if (complaint.status === "submitted") {
            label = complaint.backendStatus === "VERIFIED" ? "Assign" : "Verify";
        }

        if (complaint.status === "approval") {
            label = "Review";
        }

        const button = createElement(
            "button",
            "review-btn",
            label
        );

        button.type = "button";

        button.addEventListener("click", function () {
            openComplaint(complaint.id);
        });

        return button;

    }

    function createEmptyRow(body, columns, message) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = columns;
        cell.className = "empty-state";
        cell.textContent = message;

        row.appendChild(cell);
        body.appendChild(row);

    }


    /* =====================================
       COMPLAINTS REQUIRING ATTENTION
    ===================================== */

    function displayAttentionTable() {

        const body = $("attentionTableBody");

        body.replaceChildren();

        const records = sortComplaints(
            complaints.filter(complaint =>
                complaint.status === "submitted" ||
                complaint.status === "approval"
            )
        );

        records.slice(0, 6).forEach(complaint => {

            const row = document.createElement("tr");

            createCell(row, complaint.id, "complaint-id");
            createCell(row, complaint.title);
            createCell(row, complaint.location);

            createCell(
                row,
                createPriorityBadge(complaint.priority)
            );

            createCell(
                row,
                createStatusBadge(complaint.status, complaint.backendStatus)
            );

            createCell(
                row,
                createReviewButton(complaint)
            );

            body.appendChild(row);

        });

        if (records.length === 0) {

            createEmptyRow(
                body,
                6,
                "No complaints require attention."
            );

        }

    }


    /* =====================================
       DEPARTMENT SELECT OPTIONS
    ===================================== */

    function populateDepartmentOptions() {

        const filter = $("departmentFilter");
        const assignment = $("assignDepartment");
        const oldFilter = filter.value;
        filter.replaceChildren(new Option("All departments", "all"));
        assignment.replaceChildren(new Option("Select department", ""));

        departments.forEach(department => {

            const filterOption = new Option(
                department.name,
                department.name
            );

            const assignmentOption = new Option(
                department.name,
                department.name
            );

            filter.add(filterOption);
            if (department.active) assignment.add(assignmentOption);

        });

        filter.add(
            new Option("Not assigned", "unassigned")
        );
        filter.value = Array.from(filter.options).some(o => o.value === oldFilter) ? oldFilter : "all";

    }


    /* =====================================
       ALL COMPLAINTS AND FILTERS
    ===================================== */

    function displayAllComplaints() {

        const body = $("allComplaintsBody");

        const search = $("complaintSearch")
            .value.trim().toLowerCase();

        const status = $("statusFilter").value;
        const priority = $("priorityFilter").value;
        const department = $("departmentFilter").value;

        const filtered = complaints.filter(complaint => {

            const searchableText = [
                complaint.id,
                complaint.title,
                complaint.category,
                complaint.location
            ].join(" ").toLowerCase();

            const matchesSearch =
                searchableText.includes(search);

            const matchesStatus =
                status === "all" ||
                complaint.status === status;

            const matchesPriority =
                priority === "all" ||
                complaint.priority === priority;

            const matchesDepartment =
                department === "all" ||
                (
                    department === "unassigned" &&
                    !complaint.department
                ) ||
                complaint.department === department;

            return matchesSearch &&
                matchesStatus &&
                matchesPriority &&
                matchesDepartment;

        });

        body.replaceChildren();

        sortComplaints(filtered).forEach(complaint => {

            const row = document.createElement("tr");

            createCell(row, complaint.id, "complaint-id");
            createCell(row, complaint.title);
            createCell(row, complaint.location);

            createCell(
                row,
                complaint.department || "Not assigned"
            );

            createCell(
                row,
                createPriorityBadge(complaint.priority)
            );

            createCell(
                row,
                createStatusBadge(complaint.status, complaint.backendStatus)
            );

            createCell(
                row,
                createReviewButton(complaint)
            );

            body.appendChild(row);

        });

        setText(
            "complaintCount",
            `${filtered.length} ${
                filtered.length === 1
                    ? "complaint"
                    : "complaints"
            } found`
        );

        $("noComplaints").hidden =
            filtered.length !== 0;

    }

    $("complaintSearch").addEventListener(
        "input",
        displayAllComplaints
    );

    [
        "statusFilter",
        "priorityFilter",
        "departmentFilter"
    ].forEach(id => {

        $(id).addEventListener(
            "change",
            displayAllComplaints
        );

    });

    $("resetFilters").addEventListener("click", () => {

        $("complaintSearch").value = "";
        $("statusFilter").value = "all";
        $("priorityFilter").value = "all";
        $("departmentFilter").value = "all";

        displayAllComplaints();

    });


    /* =====================================
       VERIFICATION TABLE
    ===================================== */

    function displayVerificationTable() {

        const body = $("verificationTableBody");

        const records = sortComplaints(
            complaints.filter(
                complaint => complaint.status === "submitted"
            )
        );

        body.replaceChildren();

        records.forEach(complaint => {

            const row = document.createElement("tr");

            createCell(row, complaint.id, "complaint-id");
            createCell(row, complaint.title);
            createCell(row, complaint.category);
            createCell(row, formatDate(complaint.date));
            createCell(row, complaint.location);

            createCell(
                row,
                createReviewButton(complaint)
            );

            body.appendChild(row);

        });

        $("noPendingVerification").hidden =
            records.length !== 0;

    }


    /* =====================================
       RESOLUTION APPROVAL TABLE
    ===================================== */

    function displayApprovalTable() {

        const body = $("approvalTableBody");

        const records = complaints.filter(
            complaint => complaint.status === "approval"
        );

        body.replaceChildren();

        records.forEach(complaint => {

            const row = document.createElement("tr");

            createCell(row, complaint.id, "complaint-id");
            createCell(row, complaint.title);
            createCell(row, complaint.department);

            createCell(
                row,
                formatDate(complaint.completionDate)
            );

            createCell(
                row,
                createReviewButton(complaint)
            );

            body.appendChild(row);

        });

        $("noPendingApprovals").hidden =
            records.length !== 0;

    }


    /* =====================================
       DEPARTMENT STATISTICS
    ===================================== */

    function getDepartmentStats(name) {

        const records = complaints.filter(
            complaint => complaint.department === name
        );

        const total = records.length;

        const resolved = records.filter(
            complaint => complaint.status === "resolved"
        ).length;

        const active = records.filter(
            complaint =>
                complaint.status !== "resolved" &&
                complaint.status !== "rejected"
        ).length;

        const rate = total > 0
            ? Math.round((resolved / total) * 100)
            : 0;

        return {
            total,
            resolved,
            active,
            rate
        };

    }

    function createPerformanceBar(rate) {

        const track = createElement(
            "div",
            "performance-track"
        );

        const fill = createElement(
            "div",
            "performance-fill"
        );

        fill.style.width = `${rate}%`;

        track.setAttribute("role", "progressbar");
        track.setAttribute("aria-label", "Resolution rate");
        track.setAttribute("aria-valuemin", "0");
        track.setAttribute("aria-valuemax", "100");
        track.setAttribute("aria-valuenow", rate);

        track.appendChild(fill);

        return track;

    }

    function displayDepartmentPerformance() {

        const container = $("departmentPerformance");

        container.replaceChildren();

        departments.forEach(department => {

            const stats = getDepartmentStats(
                department.name
            );

            const item = createElement(
                "div",
                "performance-item"
            );

            const heading = createElement(
                "div",
                "performance-heading"
            );

            heading.appendChild(
                createElement("span", "", department.name)
            );

            heading.appendChild(
                createElement(
                    "strong",
                    "",
                    stats.total ? `${stats.rate}%` : "N/A"
                )
            );

            item.appendChild(heading);

            if (stats.total > 0) {

                item.appendChild(
                    createPerformanceBar(stats.rate)
                );

            }

            item.appendChild(
                createElement(
                    "p",
                    "performance-caption",
                    `${stats.resolved} of ${stats.total} complaints resolved`
                )
            );

            container.appendChild(item);

        });

    }


    /* =====================================
       DEPARTMENT CARDS
    ===================================== */

    function displayDepartmentCards() {

        const container = $("departmentGrid");

        container.replaceChildren();

        departments.forEach(department => {

            const stats = getDepartmentStats(
                department.name
            );

            const card = createElement(
                "article",
                "department-card"
            );

            const header = createElement(
                "div",
                "department-card-header"
            );

            const icon = createElement(
                "div",
                "department-icon"
            );

            icon.appendChild(
                createIcon(department.icon)
            );

            const information = document.createElement("div");

            information.appendChild(
                createElement("h3", "", department.name)
            );

            information.appendChild(
                createElement("p", "", department.active ? "Active department" : "Inactive department")
            );

            header.append(icon, information);
            card.appendChild(header);

            const statsContainer = createElement(
                "div",
                "department-card-stats"
            );

            [
                ["Total", stats.total],
                ["Active", stats.active],
                ["Resolved", stats.resolved]
            ].forEach(([label, value]) => {

                const item = document.createElement("div");

                item.append(
                    createElement("strong", "", value),
                    createElement("span", "", label)
                );

                statsContainer.appendChild(item);

            });

            card.appendChild(statsContainer);

            card.appendChild(
                createElement(
                    "p",
                    "performance-caption",
                    stats.total
                        ? `Resolution rate: ${stats.rate}%`
                        : "No assigned complaints"
                )
            );

            if (stats.total > 0) {

                card.appendChild(
                    createPerformanceBar(stats.rate)
                );

            }

            const button = createElement(
                "button",
                "review-btn",
                "View complaints"
            );

            button.type = "button";
            button.style.marginTop = "16px";

            button.addEventListener("click", () => {

                $("complaintSearch").value = "";
                $("statusFilter").value = "all";
                $("priorityFilter").value = "all";

                $("departmentFilter").value =
                    department.name;

                displayAllComplaints();

                showSection("complaints");

            });

            card.appendChild(button);
            container.appendChild(card);

        });

    }


    /* =====================================
       ADMINISTRATIVE ACTIVITY
    ===================================== */

    function displayActivity() {

        const recent = $("recentActivity");
        const table = $("activityLogBody");

        recent.replaceChildren();
        table.replaceChildren();

        activityLogs.slice(0, 5).forEach(log => {

            const item = createElement(
                "div",
                "activity-item"
            );

            const icon = createElement(
                "div",
                "activity-icon"
            );

            icon.appendChild(createIcon("history"));

            const content = document.createElement("div");

            content.appendChild(
                createElement("strong", "", log.action)
            );

            content.appendChild(
                createElement("p", "", log.complaintId)
            );

            content.appendChild(
                createElement(
                    "small",
                    "",
                    formatDate(log.date)
                )
            );

            item.append(icon, content);
            recent.appendChild(item);

        });

        activityLogs.forEach(log => {

            const row = document.createElement("tr");

            createCell(
                row,
                log.date.toLocaleString("en-IN")
            );

            createCell(row, log.userName);
            createCell(row, log.action);
            createCell(row, log.complaintId);

            table.appendChild(row);

        });

    }


    /* =====================================
       CHART CONFIGURATION
    ===================================== */

    function renderChart(id, config) {

        if (typeof Chart === "undefined") {

            const canvas = $(id);

            if (canvas && !canvas.hidden) {

                canvas.hidden = true;

                const message = createElement(
                    "p",
                    "empty-state",
                    "Chart library could not be loaded."
                );

                canvas.parentElement.appendChild(message);

            }

            return;

        }

        if (charts[id]) {
            charts[id].destroy();
        }

        charts[id] = new Chart($(id), config);

    }

    function axisOptions() {

        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        };

    }


    /* =====================================
       CHART 1 - COMPLAINT TRENDS
    ===================================== */

    function displayTrendChart() {

        const dates = [];

        for (let i = 6; i >= 0; i--) {

            const date = new Date();

            date.setDate(date.getDate() - i);

            dates.push(localDateKey(date));

        }

        const reported = dates.map(date =>
            complaints.filter(
                complaint => complaint.date === date
            ).length
        );

        const resolved = dates.map(date =>
            complaints.filter(
                complaint => complaint.resolvedDate === date
            ).length
        );

        const options = axisOptions();

        options.plugins.legend = {
            display: true,
            position: "bottom"
        };

        renderChart("complaintTrendChart", {

            type: "line",

            data: {

                labels: dates.map(date =>
                    formatDate(date)
                ),

                datasets: [
                    {
                        label: "Reported",
                        data: reported,
                        borderColor: "#52748A",
                        backgroundColor: "#52748A",
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 3
                    },
                    {
                        label: "Resolved (recorded audit events)",
                        data: resolved,
                        borderColor: "#007E68",
                        backgroundColor: "#007E68",
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 3
                    }
                ]

            },

            options

        });

    }


    /* =====================================
       CHART 2 - STATUS DISTRIBUTION
    ===================================== */

    function displayStatusChart() {

        const statuses = Object.keys(statusLabels);

        renderChart("statusChart", {

            type: "doughnut",

            data: {

                labels: statuses.map(
                    status => statusLabels[status]
                ),

                datasets: [{
                    data: statuses.map(countStatus),
                    backgroundColor: statuses.map(
                        status => statusColors[status]
                    ),
                    borderColor: "#FFFFFF",
                    borderWidth: 3,
                    hoverOffset: 5
                }]

            },

            options: {

                responsive: true,
                maintainAspectRatio: false,
                cutout: "65%",

                plugins: {

                    legend: {
                        position: "bottom",
                        labels: {
                            boxWidth: 10,
                            padding: 12,
                            font: {
                                size: 11
                            }
                        }
                    }

                }

            }

        });

    }


    /* =====================================
       CHART 3 - COMPLAINT CATEGORIES
    ===================================== */

    function displayCategoryChart() {

        const categories = [
            ...new Set(
                complaints.map(
                    complaint => complaint.category
                )
            )
        ];

        renderChart("categoryChart", {

            type: "bar",

            data: {

                labels: categories,

                datasets: [{
                    label: "Complaints",
                    data: categories.map(category =>
                        complaints.filter(
                            complaint =>
                                complaint.category === category
                        ).length
                    ),
                    backgroundColor: "#52748A",
                    borderRadius: 4
                }]

            },

            options: axisOptions()

        });

    }


    /* =====================================
       CHART 4 - DEPARTMENT WORKLOAD
    ===================================== */

    function displayDepartmentChart() {

        const options = {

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

        };

        renderChart("departmentChart", {

            type: "bar",

            data: {

                labels: departments.map(
                    department => department.name
                ),

                datasets: [{
                    label: "Active complaints",
                    data: departments.map(
                        department =>
                            getDepartmentStats(
                                department.name
                            ).active
                    ),
                    backgroundColor: "#007E68",
                    borderRadius: 4
                }]

            },

            options

        });

    }

    function displayCharts() {

        if (currentSection === "overview") {

            displayTrendChart();
            displayStatusChart();

        }

        if (currentSection === "analytics") {

            displayCategoryChart();
            displayDepartmentChart();

        }

    }


    /* =====================================
       COMPLAINT DETAILS DIALOG
    ===================================== */

    const dialog = $("complaintDialog");

    const actionButtons = ["assignComplaintBtn", "rejectComplaintBtn",
        "approveResolutionBtn", "returnComplaintBtn"];

    function setBusy(value) {
        busy = value;
        actionButtons.forEach(id => { $(id).disabled = value; });
        $("closeDialog").disabled = value;
    }

    function showEvidence(id, images) {
        const element = $(id);
        const parent = element.parentElement;
        parent.querySelectorAll("[data-extra-evidence]").forEach(node => node.remove());
        const ordered = images.slice().sort((a,b) =>
            String(b.uploadedAt).localeCompare(String(a.uploadedAt)));
        const render = (img, record) => {
            img.src = "/api/images/" + encodeURIComponent(record.id);
            img.hidden = false;
            img.onerror = () => {
                img.hidden = true;
                notice("An evidence image could not be loaded.");
            };
        };
        element.hidden = !ordered.length;
        element.removeAttribute("src");
        if (ordered.length) render(element, ordered[0]);
        ordered.slice(1).forEach(record => {
            const img = createElement("img", element.className);
            img.alt = element.alt;
            img.dataset.extraEvidence = "true";
            render(img, record);
            parent.appendChild(img);
        });
    }

    async function openComplaint(id) {
        if (!loaded || busy || dialog.open) return;
        const version = ++dialogVersion;
        selectedComplaint = null;
        actionButtons.forEach(id => { $(id).hidden = true; });
        ["assignmentFields", "actionNotesField", "completionEvidenceSection"].forEach(id => { $(id).hidden = true; });
        ["dialogCategory","dialogLocation","dialogReportedDate","dialogStatus","dialogDescription"].forEach(id => setText(id,""));
        showEvidence("dialogImage", []);
        showEvidence("completionImage", []);
        $("noEvidence").hidden = true;
        setText("dialogTitle", "Loading complaint…");
        setText("dialogComplaintId", id);
        setText("actionMessage", "");
        dialog.showModal();
        try {
            const [record, history, images] = await Promise.all([
                getData("/complaints/" + id),
                getData("/complaints/" + id + "/history"),
                getData("/images/complaint/" + id)
            ]);
            if (version !== dialogVersion || !dialog.open) return;
            const c = mapComplaint(record);
            selectedComplaint = c;
            const last = history.slice().sort((a,b) =>
                String(b.changedAt).localeCompare(String(a.changedAt)));
            setText("dialogTitle", c.title);
            setText("dialogComplaintId", c.id);
            setText("dialogCategory", c.category);
            setText("dialogLocation", c.location);
            setText("dialogReportedDate", formatDate(c.date));
            setText("dialogStatus", statusName(c.backendStatus));
            setText("dialogDescription", c.description);
            const issue = images.filter(i => i.imageType === "ISSUE");
            const repair = images.filter(i => i.imageType === "REPAIR");
            showEvidence("dialogImage", issue);
            $("noEvidence").hidden = issue.length > 0;
            const completion = last.find(h => h.newStatus === "COMPLETION_SUBMITTED");
            $("completionEvidenceSection").hidden = !(completion || repair.length || c.status === "approval");
            setText("completionNotes", completion?.remarks || "No completion remarks recorded.");
            showEvidence("completionImage", repair);
            const pending = c.status === "submitted";
            const approval = c.status === "approval";
            const close = c.backendStatus === "RESOLVED";
            $("assignmentFields").hidden = !pending;
            $("actionNotesField").hidden = !(pending || approval || close);
            $("assignComplaintBtn").hidden = !pending;
            $("assignComplaintBtn").textContent = c.backendStatus === "VERIFIED" ? "Assign complaint" : "Verify and assign";
            $("rejectComplaintBtn").hidden = !pending || c.backendStatus === "VERIFIED";
            $("approveResolutionBtn").hidden = !(approval || close);
            $("approveResolutionBtn").textContent = close ? "Close complaint" : "Approve resolution";
            $("returnComplaintBtn").hidden = !approval;
            $("assignDepartment").value = c.department;
            if ($("assignDepartment").selectedIndex === -1) $("assignDepartment").value = "";
            $("assignPriority").value = ["low","medium","high","urgent"].includes(c.priority) ? c.priority : "medium";
            $("actionNotes").value = "";
            refreshIcons();
        } catch (error) {
            if (version === dialogVersion && dialog.open) {
                setText("dialogTitle", "Unable to load complaint");
                setText("actionMessage", error.message);
            }
        }
    }

    $("closeDialog").addEventListener("click", () => { if (!busy) dialog.close(); });
    dialog.addEventListener("cancel", e => { if (busy) e.preventDefault(); });
    dialog.addEventListener("close", () => { dialogVersion++; selectedComplaint = null; });
    $("complaintActionForm").addEventListener("submit", event => event.preventDefault());

    async function runAction(action) {
        if (!selectedComplaint || busy || !loaded) return;
        const c = selectedComplaint;
        const path = "/complaints/" + c.id;
        const remarks = $("actionNotes").value.trim();
        if (remarks.length > 500) return setText("actionMessage", "Remarks must not exceed 500 characters.");
        const department = departments.find(d => d.name === $("assignDepartment").value && d.active);
        const priority = $("assignPriority").value.toUpperCase();
        if (action === "assign" && (!department || !["LOW","MEDIUM","HIGH","URGENT"].includes(priority))) {
            return setText("actionMessage", "Choose an active department and priority.");
        }
        if (["reject","return"].includes(action) && !remarks) return setText("actionMessage", "Enter the reason first.");
        if (!confirm("Confirm this complaint action?")) return;
        setBusy(true);
        setText("actionMessage", "Saving to the database…");
        const status = async value => {
            await API.patch(path + "/status", {status: value, remarks});
            c.backendStatus = value;
        };
        try {
            // Each transition is validated by the server. If a later step fails,
            // the dashboard reloads so verified complaints can be assigned again.
            if (action === "assign" || action === "reject") {
                if (c.backendStatus === "SUBMITTED") await status("UNDER_REVIEW");
                if (action === "assign") {
                    if (c.backendStatus === "UNDER_REVIEW") await status("VERIFIED");
                    await API.patch(path + "/assign", {departmentId: department.id, priority, remarks});
                } else await status("REJECTED");
            } else if (action === "approve") {
                await status(c.backendStatus === "RESOLVED" ? "CLOSED" : "RESOLVED");
            } else if (action === "return") await status("IN_PROGRESS");
            dialog.close();
            const ok = await loadDashboard();
            if (ok) notice("Complaint updated successfully.");
        } catch (error) {
            dialog.close();
            await loadDashboard();
            notice("Action did not fully complete: " + error.message +
                ". Earlier steps may have been saved. Reopen the complaint to check its current status.");
        } finally { setBusy(false); }
    }
    [["assignComplaintBtn","assign"],["rejectComplaintBtn","reject"],
     ["approveResolutionBtn","approve"],["returnComplaintBtn","return"]]
        .forEach(([id, action]) => $(id).addEventListener("click", () => runAction(action)));

    /* =====================================
       SIDEBAR NAVIGATION
    ===================================== */

    const sidebar = $("dashboardSidebar");

    const sidebarLinks = document.querySelectorAll(
        ".sidebar-link[data-section]"
    );

    function closeSidebar() {

        sidebar.classList.remove("open", "show", "active");

        $("menuToggle").setAttribute(
            "aria-expanded",
            "false"
        );

    }

    function showSection(sectionName) {

        const target = $(`${sectionName}Section`);

        if (!target) return;

        currentSection = sectionName;

        document.querySelectorAll(
            ".dashboard-section"
        ).forEach(section => {

            section.hidden = section !== target;

        });

        sidebarLinks.forEach(link => {

            const active =
                link.dataset.section === sectionName;

            link.classList.toggle("active", active);

            if (active) {

                link.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                link.removeAttribute("aria-current");

            }

        });

        closeSidebar();

        window.scrollTo({
            top: 0,
            behavior: "auto"
        });

        displayCharts();
        refreshIcons();

    }

    sidebarLinks.forEach(link => {

        link.addEventListener("click", () => {

            showSection(link.dataset.section);

        });

    });


    /* =====================================
       MOBILE NAVIGATION
    ===================================== */

    $("menuToggle").addEventListener("click", () => {

        const isOpen =
            $("menuToggle").getAttribute(
                "aria-expanded"
            ) === "true";

        sidebar.classList.toggle("open", !isOpen);

        $("menuToggle").setAttribute(
            "aria-expanded",
            String(!isOpen)
        );

    });

    document.addEventListener("click", event => {

        if (
            window.innerWidth <= 900 &&
            !sidebar.contains(event.target) &&
            !$("menuToggle").contains(event.target)
        ) {

            closeSidebar();

        }

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeSidebar();
        }

    });

    window.addEventListener("resize", () => {

        if (window.innerWidth > 900) {
            closeSidebar();
        }

    });


    /* =====================================
       HEADER BUTTONS
    ===================================== */

    $("notificationBtn").addEventListener("click", () => {

        if (countStatus("submitted") > 0) {

            showSection("verification");

        } else if (countStatus("approval") > 0) {

            showSection("approvals");

        } else {

            showSection("overview");

        }

    });

    $("profileBtn").addEventListener("click", () => {

        showSection("settings");

    });

    $("viewAllComplaints").addEventListener(
        "click",
        () => {

            $("complaintSearch").value = "";
            $("statusFilter").value = "all";
            $("priorityFilter").value = "all";
            $("departmentFilter").value = "all";

            displayAllComplaints();

            showSection("complaints");

        }
    );


    /* =====================================
       SIGN OUT
    ===================================== */

    /* =====================================
       REFRESH DASHBOARD
    ===================================== */

    function refreshDashboard() {

        displayStatistics();
        displayAttentionTable();
        displayAllComplaints();
        displayVerificationTable();
        displayApprovalTable();
        displayDepartmentPerformance();
        displayDepartmentCards();
        displayActivity();
        displayCharts();

        refreshIcons();

    }


    /* =====================================
       INITIALISE APPLICATION
    ===================================== */

    function makeForm(container, title, fields, buttonLabel, onSubmit) {
        const form = createElement("form", "dashboard-panel");
        form.appendChild(createElement("h2", "", title));
        const inputs = {};
        fields.forEach(([key, label, type, required, options]) => {
            const group = createElement("div", "form-field");
            const input = document.createElement(type === "select" ? "select" : "input");
            input.id = "admin-" + key;
            if (type === "select") {
                input.add(new Option("Select department",""));
                options.forEach(d => input.add(new Option(d.name, d.id)));
            } else input.type = type;
            input.required = required;
            if (key === "password") { input.minLength = 8; input.maxLength = 72; input.autocomplete = "new-password"; }
            if (key === "phone" || key === "departmentPhone") { input.pattern = "[0-9]{10}"; input.maxLength = 10; }
            const caption = createElement("label", "", label);
            caption.htmlFor = input.id;
            group.append(caption, input);
            form.appendChild(group);
            inputs[key] = input;
        });
        const button = createElement("button", "primary-btn", buttonLabel);
        button.type = "submit";
        const message = createElement("p", "action-message");
        message.setAttribute("role", "status");
        form.append(button, message);
        form.addEventListener("submit", async e => {
            e.preventDefault();
            if (button.disabled || !loaded) return;
            button.disabled = true;
            try {
                const data = Object.fromEntries(Object.entries(inputs).map(([key,input]) =>
                    [key, key === "password" ? input.value : input.value.trim()]));
                if (data.password && new TextEncoder().encode(data.password).length > 72)
                    throw new Error("Password must not exceed 72 UTF-8 bytes.");
                await onSubmit(data);
                form.reset();
            } catch (error) { message.textContent = error.message; }
            finally { button.disabled = false; }
        });
        container.appendChild(form);
        return form;
    }

    function displayUsers() {
        const panel = document.querySelector("#usersSection .dashboard-panel");
        panel.replaceChildren();
        const wrapper = createElement("div", "table-wrapper");
        const table = createElement("table", "complaint-table admin-table");
        const head = document.createElement("thead");
        const heading = document.createElement("tr");
        ["Name", "Email", "Role", "Department"].forEach(label => heading.appendChild(createElement("th","",label)));
        head.appendChild(heading);
        const body = document.createElement("tbody");
        users.forEach(user => {
            const row = document.createElement("tr");
            [user.fullName, user.email, statusName(user.role),
                departments.find(d => d.id === user.departmentId)?.name || "—"]
                .forEach(value => createCell(row,value || "—"));
            body.appendChild(row);
        });
        if (!users.length) createEmptyRow(body,4,"No accounts found.");
        table.append(head, body); wrapper.appendChild(table); panel.appendChild(wrapper);
        makeForm(panel, "Create department account", [
            ["fullName","Full name","text",true], ["email","Email","email",true],
            ["phone","Phone (optional)","tel",false], ["password","Password","password",true],
            ["departmentId","Department","select",true,departments.filter(d => d.active)]
        ], "Create account", async data => {
            await API.post("/users/department-account",{...data,departmentId:Number(data.departmentId)});
            if (await loadDashboard()) notice("Department account created successfully.");
        });
    }

    function setupDepartmentCreation() {
        const button = $("addDepartmentBtn");
        button.disabled = false;
        button.removeAttribute("title");
        button.addEventListener("click", () => {
            const existing = $("admin-department-create");
            if (existing) { existing.remove(); return; }
            const wrapper = createElement("div","");
            wrapper.id = "admin-department-create";
            $("departmentGrid").before(wrapper);
            makeForm(wrapper,"Add department",[
                ["name","Department name","text",true],
                ["description","Description","text",false],
                ["departmentEmail","Email","email",false],
                ["departmentPhone","Phone","tel",false]
            ],"Create department",async data => {
                await API.post("/departments",{name:data.name,description:data.description,
                    email:data.departmentEmail,phone:data.departmentPhone});
                wrapper.remove();
                if (await loadDashboard()) notice("Department created successfully.");
            });
            wrapper.scrollIntoView({block:"nearest"});
        });
    }

    function displayProfile(user) {
        setText("headerUsername",user.fullName);
        document.querySelector(".profile-information h2").textContent = user.fullName;
        document.querySelectorAll(".profile-avatar,.large-avatar").forEach(el =>
            el.textContent = (user.fullName || "A").trim().slice(0,1).toUpperCase());
        const values = [user.fullName,user.email,"Administrator","Connected to CivicFix"];
        document.querySelectorAll(".profile-details > div > p").forEach((el,i) => el.textContent = values[i] || "");
        document.querySelector(".demo-notice").textContent = "Password changes are not available in this dashboard yet.";
        document.querySelector(".dashboard-footer p:last-child").textContent = "CivicFix — Administrator portal";
        document.querySelector("#activitySection .section-heading p").textContent = "Review recorded system and administrative activity.";
        document.querySelector("#activitySection th:nth-child(2)").textContent = "User";
        document.querySelector("#activitySection th:nth-child(4)").textContent = "Record";
        document.querySelector("#statusFilter option[value=submitted]").textContent = "Pending verification / assignment";
    }

    async function initialise() {
        displayDate();
        try {
            const user = (await API.me()).data;
            if (user.role !== "ADMIN") return;
            displayProfile(user);
            const ok = await loadDashboard();
            if (ok) setupDepartmentCreation();
        } catch (error) {
            notice("Unable to verify administrator session: " + error.message);
            if (error.status === 401 || error.status === 403) location.replace("login.html");
        }
    }
    initialise();

});
