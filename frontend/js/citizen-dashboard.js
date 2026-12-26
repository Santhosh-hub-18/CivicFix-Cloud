// ========================================
// CITIZEN DATA
// ========================================

const citizen = {
    name: "Loading...",
    email: "",
    role: "Citizen"
};

const complaints = [];
const notifications = [];


// ========================================
// INITIALISE LUCIDE ICONS
// ========================================

function refreshIcons() {

    if (typeof lucide !== "undefined") {

        lucide.createIcons();

    }

}


// ========================================
// DISPLAY CITIZEN INFORMATION
// ========================================

function displayCitizen() {

    document.getElementById("welcomeName")
        .textContent = citizen.name;

    document.getElementById("headerUsername")
        .textContent = citizen.name;

    document.getElementById("profileName")
        .textContent = citizen.name;

    document.getElementById("profileFullName")
        .textContent = citizen.name;

    document.getElementById("profileEmail")
        .textContent = citizen.email;

    const initial = citizen.name.charAt(0).toUpperCase();

    document.querySelectorAll(".large-avatar, .profile-avatar")
    .forEach(avatar => {
        avatar.textContent = initial;
    });

}


// ========================================
// DASHBOARD STATISTICS
// ========================================

function getStatistics() {

    return {

        total: complaints.length,

        pending: complaints.filter(
            complaint => complaint.status === "pending"
        ).length,

        progress: complaints.filter(
            complaint => complaint.status === "progress"
        ).length,

        resolved: complaints.filter(
            complaint => complaint.status === "resolved"
        ).length

    };

}


function displayStatistics() {

    const stats = getStatistics();

    document.getElementById("totalComplaints")
        .textContent = stats.total;

    document.getElementById("pendingComplaints")
        .textContent = stats.pending;

    document.getElementById("progressComplaints")
        .textContent = stats.progress;

    document.getElementById("resolvedComplaints")
        .textContent = stats.resolved;

}


// ========================================
// CHART.JS ANALYTICS
// ========================================

let complaintChart = null;

function displayChart() {

    const canvas = document.getElementById("complaintChart");

    if (typeof Chart === "undefined") {

        const message = document.createElement("p");

        message.textContent =
            "Chart unavailable. Check your internet connection.";

        canvas.replaceWith(message);

        return;

    }

    const stats = getStatistics();

    canvas.setAttribute(
        "aria-label",
        `Pending: ${stats.pending}, In progress: ${stats.progress}, Resolved: ${stats.resolved}`
    );

    if (complaintChart) {

        complaintChart.destroy();

    }

    complaintChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels: [
                "Pending",
                "In progress",
                "Resolved"
            ],

            datasets: [

                {
                    label: "Complaints",

                    data: [
                        stats.pending,
                        stats.progress,
                        stats.resolved
                    ],

                    backgroundColor: [
                        "#B7791F",
                        "#52748A",
                        "#007E68"
                    ],

                    borderRadius: 3,

                    maxBarThickness: 65

                }

            ]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            animation: {
                duration: window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches ? 0 : 600
            },

            plugins: {

                legend: {
                    display: false
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    suggestedMax: 3,

                    ticks: {
                        stepSize: 1,
                        precision: 0
                    },

                    grid: {
                        color: "#E3EBE7"
                    }

                },

                x: {

                    grid: {
                        display: false
                    }

                }

            }

        }

    });

}


// ========================================
// SORT COMPLAINTS BY REPORTED DATE
// ========================================

function sortComplaints(records) {

    return [...records].sort(function (a, b) {

        return new Date(b.sortDate || b.date) - new Date(a.sortDate || a.date);

    });

}


// ========================================
// CREATE COMPLAINT TABLE ROW
// ========================================

function createComplaintRow(complaint) {

    const row = document.createElement("tr");


    // Complaint ID

    const idCell = document.createElement("td");

    idCell.textContent = complaint.id;

    row.appendChild(idCell);


    // Complaint title

    const titleCell = document.createElement("td");

    titleCell.textContent = complaint.title;

    row.appendChild(titleCell);


    // Reported date

    const dateCell = document.createElement("td");

    dateCell.textContent = complaint.date;

    row.appendChild(dateCell);


    // Complaint status

    const statusCell = document.createElement("td");

    const statusBadge = document.createElement("span");

    statusBadge.className =
        `status-badge ${complaint.status}`;

    statusBadge.textContent = complaint.statusName;

    statusCell.appendChild(statusBadge);

    row.appendChild(statusCell);


    // Track complaint link

    const actionCell = document.createElement("td");

    const trackLink = document.createElement("a");

    trackLink.className = "track-link";

    trackLink.textContent = "Track";

    trackLink.href =
        `track.html?id=${encodeURIComponent(complaint.id)}`;

    actionCell.appendChild(trackLink);

    row.appendChild(actionCell);

    return row;

}


// ========================================
// DISPLAY RECENT COMPLAINTS
// ========================================

function displayRecentComplaints() {

    const tableBody =
        document.getElementById("recentComplaintsBody");

    tableBody.replaceChildren();

    const recentComplaints =
        sortComplaints(complaints).slice(0, 5);

    recentComplaints.forEach(function (complaint) {

        tableBody.appendChild(
            createComplaintRow(complaint)
        );

    });

}


// ========================================
// MY COMPLAINTS - SEARCH AND FILTER
// ========================================

const complaintSearch =
    document.getElementById("complaintSearch");

const complaintStatusFilter =
    document.getElementById("complaintStatusFilter");


function displayAllComplaints() {

    const tableBody =
        document.getElementById("allComplaintsBody");

    const noComplaints =
        document.getElementById("noComplaints");

    const searchText =
        complaintSearch.value.trim().toLowerCase();

    const selectedStatus =
        complaintStatusFilter.value;


    const filteredComplaints = complaints.filter(

        function (complaint) {

            const matchesSearch = [

                complaint.id,
                complaint.title,
                complaint.category

            ].some(function (value) {

                return value.toLowerCase()
                    .includes(searchText);

            });

            const matchesStatus =

                selectedStatus === "all" ||

                complaint.status === selectedStatus;

            return matchesSearch && matchesStatus;

        }

    );


    tableBody.replaceChildren();

    noComplaints.hidden =
        filteredComplaints.length !== 0;

    sortComplaints(filteredComplaints)
        .forEach(function (complaint) {

            tableBody.appendChild(
                createComplaintRow(complaint)
            );

        });

}


complaintSearch.addEventListener(
    "input",
    displayAllComplaints
);

complaintStatusFilter.addEventListener(
    "change",
    displayAllComplaints
);


// ========================================
// RECENT ACTIVITY
// ========================================

function displayRecentActivity() {

    const activityList =
        document.getElementById("recentActivity");

    activityList.replaceChildren();

    notifications.slice(0, 3).forEach(

        function (notification) {

            const item = document.createElement("div");

            item.className = "activity-item";


            // Activity icon

            const iconContainer =
                document.createElement("div");

            iconContainer.className = "activity-icon";

            const icon = document.createElement("i");

            icon.setAttribute(
                "data-lucide",
                notification.icon
            );

            iconContainer.appendChild(icon);


            // Activity information

            const content = document.createElement("div");

            content.className = "activity-content";

            const title = document.createElement("h3");

            title.textContent = notification.title;

            const message = document.createElement("p");

            message.textContent = notification.message;

            const date = document.createElement("time");

            date.textContent = notification.date;

            content.append(title, message, date);

            item.append(iconContainer, content);

            activityList.appendChild(item);

        }

    );

    refreshIcons();

}


// ========================================
// NOTIFICATIONS
// ========================================

function updateNotificationCount() {

    const unreadCount = notifications.filter(

        notification => !notification.read

    ).length;

    const badge =
        document.getElementById("notificationCount");

    badge.textContent = unreadCount;

    badge.hidden = unreadCount === 0;

}


function displayNotifications() {

    const notificationList =
        document.getElementById("notificationList");

    notificationList.replaceChildren();

    notifications.forEach(function (notification) {

        const item = document.createElement("article");

        item.className = "notification-item";

        if (!notification.read) {

            item.classList.add("unread");

        }


        // Notification icon

        const iconContainer =
            document.createElement("div");

        iconContainer.className = "activity-icon";

        const icon = document.createElement("i");

        icon.setAttribute(
            "data-lucide",
            notification.icon
        );

        iconContainer.appendChild(icon);


        // Notification content

        const content = document.createElement("div");

        const title = document.createElement("h3");

        title.textContent = notification.title;

        const message = document.createElement("p");

        message.textContent = notification.message;

        const date = document.createElement("time");

        date.textContent = notification.date;

        content.append(title, message, date);

        item.append(iconContainer, content);

        notificationList.appendChild(item);

    });

    updateNotificationCount();

    refreshIcons();

}


// Mark all notifications as read

document.getElementById("markAllRead")
    .addEventListener("click", async function () {
        if (this.disabled) return;
        this.disabled = true;
        let failed = 0;
        for (const notification of notifications.filter(n => !n.read)) {
            try {
                await CivicFixAPI.patch("/notifications/" + notification.id + "/read");
                notification.read = true;
            } catch (error) { failed++; }
        }
        displayNotifications();
        this.disabled = false;
        if (failed) alert("Some notifications could not be updated. Please try again.");
    });


// ========================================
// SIDEBAR NAVIGATION
// ========================================

const sidebar =
    document.getElementById("dashboardSidebar");

const menuToggle =
    document.getElementById("menuToggle");

const sidebarLinks =
    document.querySelectorAll(".sidebar-link[data-section]");

const dashboardSections =
    document.querySelectorAll(".dashboard-section");


function closeSidebar() {

    sidebar.classList.remove("open");

    menuToggle.setAttribute("aria-expanded", "false");

}


function showSection(sectionName) {

    const selectedSection =
        document.getElementById(`${sectionName}Section`);

    if (!selectedSection) {

        return;

    }


    // Hide all dashboard sections

    dashboardSections.forEach(function (section) {

        section.hidden = true;

    });


    // Display selected section

    selectedSection.hidden = false;


    // Update active navigation link

    sidebarLinks.forEach(function (link) {

        const isActive =
            link.dataset.section === sectionName;

        link.classList.toggle("active", isActive);

        if (isActive) {

            link.setAttribute("aria-current", "page");

        } else {

            link.removeAttribute("aria-current");

        }

    });


    closeSidebar();

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });


    // Resize chart when overview becomes visible

    if (sectionName === "overview" && complaintChart) {

        complaintChart.resize();

    }

    refreshIcons();

}


// Sidebar navigation buttons

sidebarLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        showSection(link.dataset.section);

    });

});


// ========================================
// MOBILE SIDEBAR
// ========================================

menuToggle.addEventListener("click", function () {

    const isOpen = sidebar.classList.toggle("open");

    menuToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
    );

});


// Close sidebar when clicking outside

document.addEventListener("click", function (event) {

    if (

        sidebar.classList.contains("open") &&

        !sidebar.contains(event.target) &&

        !menuToggle.contains(event.target)

    ) {

        closeSidebar();

    }

});


// Close sidebar using Escape key

document.addEventListener("keydown", function (event) {

    if (

        event.key === "Escape" &&

        sidebar.classList.contains("open")

    ) {

        closeSidebar();

        menuToggle.focus();

    }

});


window.addEventListener("resize", function () {

    if (window.innerWidth > 900) {

        closeSidebar();

    }

});


// ========================================
// HEADER BUTTONS
// ========================================

document.getElementById("notificationBtn")
    .addEventListener("click", function () {

        showSection("notifications");

    });


document.getElementById("profileBtn")
    .addEventListener("click", function () {

        showSection("profile");

    });


document.getElementById("viewAllComplaints")
    .addEventListener("click", function () {

        showSection("complaints");

    });


// ========================================
// DEMONSTRATION SIGN OUT
// ========================================

document.getElementById("logoutBtn")
    .addEventListener("click", function () {

        const confirmed = window.confirm(

            "Are you sure you want to sign out?"

        );

        if (confirmed) {

            window.location.href = "login.html";

        }

    });


// ========================================
// INITIALISE DASHBOARD
// ========================================

displayCitizen();

displayStatistics();

if (typeof Chart !== "undefined") displayChart();

displayRecentComplaints();

displayAllComplaints();

displayRecentActivity();

displayNotifications();

showSection("overview");

refreshIcons();
// PROFILE EDITING

(function () {
    function initProfileEditing() {
        const get = id => document.getElementById(id);

        const editBtn = get("editProfileBtn");
        const cancelBtn = get("cancelProfileBtn");
        const profileView = get("profileView");
        const form = get("editProfileForm");
        const message = get("profileMessage");

        editBtn.addEventListener("click", function () {
            get("editFullName").value =
                get("profileFullName").textContent.trim();

            get("editEmail").value =
                get("profileEmail").textContent.trim();

            const mobile = get("profileMobile").textContent.trim();

            get("editMobile").value =
                mobile === "Not provided" ? "" : mobile;

            profileView.hidden = true;
            form.hidden = false;
            editBtn.hidden = true;
            message.hidden = true;
        });

        function closeEditor() {
            form.hidden = true;
            profileView.hidden = false;
            editBtn.hidden = false;
        }

        cancelBtn.addEventListener("click", closeEditor);

        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            const name = get("editFullName").value.trim();
            const mobile = get("editMobile").value.trim();

            if (!name) {
                get("editFullName").focus();
                return;
            }

            const submit = form.querySelector('button[type="submit"]');
            if (submit.disabled) return;
            submit.disabled = true;
            try {
                const saved = (await CivicFixAPI.patch("/users/me/profile",{fullName:name,phone:mobile})).data;
                citizen.name = saved.fullName;
                displayCitizen();
            } catch (error) {
                message.textContent = error.message;
                message.hidden = false;
                return;
            } finally { submit.disabled = false; }
            get("profileFullName").textContent = name;
            get("profileMobile").textContent =
                mobile || "Not provided";

            ["profileName", "headerUsername", "welcomeName"]
                .forEach(id => {
                    if (get(id)) get(id).textContent = name;
                });

            closeEditor();

            message.textContent =
                "Profile updated successfully.";

            message.hidden = false;
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", initProfileEditing
        );
    } else {
        initProfileEditing();
    }
})();
// Profile photos are not yet supported by the backend.
document.getElementById("changePhotoBtn").style.display = "none";
document.getElementById("removePhotoBtn").hidden = true;
document.getElementById("profilePhotoInput").disabled = true;


// CHANGE PASSWORD FUNCTIONALITY
// ========================================

(function () {

    function initPasswordChange() {

        const changeBtn = document.getElementById("changePasswordBtn");
        const cancelBtn = document.getElementById("cancelPasswordBtn");
        const form = document.getElementById("changePasswordForm");

        const current = document.getElementById("currentPassword");
        const password = document.getElementById("newProfilePassword");
        const confirm = document.getElementById("confirmProfilePassword");

        const saveBtn = document.getElementById("savePasswordBtn");
        const match = document.getElementById("profilePasswordMatch");

        const toggles = form.querySelectorAll(".profile-password-toggle");

        function updateRule(id, valid) {

        const rule = document.getElementById(id);

        rule.style.color = valid ? "#007E68" : "#52635E";
        rule.style.fontWeight = valid ? "600" : "400";

        rule.classList.toggle("valid", valid);

}

        function validatePassword() {

            const value = password.value;

            const length = value.length >= 8 && new TextEncoder().encode(value).length <= 72;
            const letterCase = /[A-Z]/.test(value) &&
                               /[a-z]/.test(value);
            const number = /[0-9]/.test(value);
            const special = /[^A-Za-z0-9\s]/.test(value);

            const matches = value !== "" &&
                            value === confirm.value;

            updateRule("profileRuleLength", length);
            updateRule("profileRuleCase", letterCase);
            updateRule("profileRuleNumber", number);
            updateRule("profileRuleSpecial", special);

            if (confirm.value !== "") {

                match.textContent = matches
                    ? "Passwords match."
                    : "Passwords do not match.";

                match.style.color = matches
                    ? "#007E68"
                    : "#B91C1C";

            } else {

                match.textContent = "";

            }

            saveBtn.disabled = !(
                current.value.length > 0 &&
                length &&
                letterCase &&
                number &&
                special &&
                matches &&
                current.value !== value
            );
        }

        // Open password form

        changeBtn.addEventListener("click", function () {

            form.hidden = false;
            changeBtn.hidden = true;
            current.focus();

        });

        // Reset and close form

        function closePasswordForm() {

            form.reset();

            toggles.forEach(function (button) {

                const input = document.getElementById(
                    button.dataset.target
                );

                input.type = "password";
                button.textContent = "Show";
                button.setAttribute("aria-pressed", "false");
                button.setAttribute("aria-label", "Show password");

            });

            validatePassword();

            form.hidden = true;
            changeBtn.hidden = false;
            changeBtn.focus();

        }

        cancelBtn.addEventListener("click", closePasswordForm);

        // Show and hide passwords

        toggles.forEach(function (button) {

            button.addEventListener("click", function () {

                const input = document.getElementById(
                    button.dataset.target
                );

                const show = input.type === "password";

                input.type = show ? "text" : "password";

                button.textContent = show ? "Hide" : "Show";

                button.setAttribute("aria-pressed", String(show));

                button.setAttribute(
                    "aria-label",
                    show ? "Hide password" : "Show password"
                );

            });

        });

        // Live validation

        [current, password, confirm].forEach(function (input) {

            input.addEventListener("input", validatePassword);

        });

        // Handle password submission

        form.addEventListener("submit", async function (event) {

            event.preventDefault();

            validatePassword();

            if (saveBtn.disabled) return;

            saveBtn.disabled = true;
            try {
                await CivicFixAPI.post("/auth/change-password",{currentPassword:current.value,newPassword:password.value});
                form.reset();
                alert("Password changed. Please sign in again.");
                location.replace("login.html");
            } catch (error) {
                alert(error.message);
                validatePassword();
            }

        });

        validatePassword();

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initPasswordChange
        );

    } else {

        initPasswordChange();

    }

})();

async function loadCitizenDashboard() {
    try {
        const profile = await CivicFixAPI.me();

        if (profile.data.role !== "CITIZEN") {
            return;
        }

        const [reports, alerts] = await Promise.all([
            CivicFixAPI.get("/complaints/my"),
            CivicFixAPI.get("/notifications")
        ]);

        citizen.name = profile.data.fullName;
        citizen.email = profile.data.email;

        document.getElementById("profileMobile").textContent =
            profile.data.phone || "Not provided";

        complaints.splice(0, complaints.length,
            ...reports.data.map(item => ({
                id: String(item.id),
                title: item.title,
                category: item.categoryName || "",
                sortDate: item.createdAt,
                date: new Date(item.createdAt)
                    .toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                    }),
                status: ["RESOLVED", "CLOSED"].includes(item.status)
                    ? "resolved"
                    : item.status === "REJECTED"
                        ? "rejected"
                        : ["ASSIGNED", "IN_PROGRESS",
                           "COMPLETION_SUBMITTED"].includes(item.status)
                            ? "progress"
                            : "pending",
                statusName: item.status.replace(/_/g, " ")
            }))
        );

        notifications.splice(0, notifications.length,
            ...alerts.data.map(item => ({
                id: item.id,
                title: item.title,
                message: item.message,
                date: new Date(item.createdAt)
                    .toLocaleDateString("en-GB"),
                icon: "bell",
                read: item.isRead ?? item.read ?? false
            }))
        );

        displayCitizen();
        displayStatistics();

        if (typeof Chart !== "undefined") {
            displayChart();
        }

        displayRecentComplaints();
        displayAllComplaints();
        displayRecentActivity();
        displayNotifications();
        refreshIcons();

        console.log("Citizen dashboard synchronized");

    } catch (error) {
        console.error(error);

        if (error.status === 401) {
            location.replace("login.html");
        } else {
            alert("Unable to load dashboard: " + error.message);
        }
    }
}

loadCitizenDashboard();