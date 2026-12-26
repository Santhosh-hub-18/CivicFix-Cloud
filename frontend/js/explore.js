document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    // =====================================
    // ELEMENTS
    // =====================================

    const searchInput =
        document.getElementById("searchInput");

    const categoryFilter =
        document.getElementById("categoryFilter");

    const statusFilter =
        document.getElementById("statusFilter");

    const sortFilter =
        document.getElementById("sortFilter");

    const resetFilters =
        document.getElementById("resetFilters");

    const issueList =
        document.getElementById("issueList");

    const issueCount =
        document.getElementById("issueCount");

    const noIssues =
        document.getElementById("noIssues");

    const currentLocationBtn =
        document.getElementById("currentLocationBtn");

    const mapMessage =
        document.getElementById("mapMessage");

    const resolvedCount =
        document.getElementById("resolvedCount");

    const progressCount =
        document.getElementById("progressCount");

    const reportedCount =
        document.getElementById("reportedCount");


    // =====================================
    // Authorized complaint data
    let complaints = [];

    // =====================================
    // STATUS CONFIGURATION
    // =====================================

    const statusNames = {
        submitted: "Reported",
        progress: "In progress",
        resolved: "Resolved",
        rejected: "Rejected"
    };

    const stageNumbers = {
        submitted: 0,
        progress: 2,
        resolved: 3,
        rejected: 0
    };

    const stageLabels = [
        "Reported",
        "Verified",
        "In progress",
        "Resolved"
    ];


    // =====================================
    // SVG ICONS
    // =====================================

    const icons = {

        arrow: `
            <svg width="17"
                 height="17"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.8"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                <path d="m9 18 6-6-6-6"/>
            </svg>
        `,

        submitted: `
            <svg width="18"
                 height="18"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="2.5"
                 stroke-linecap="round"
                 aria-hidden="true">
                <path d="M12 5v9 M12 18v1"/>
            </svg>
        `,

        progress: `
            <svg width="17"
                 height="17"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="2"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a6 6 0 0 1-7.9 7.9l-7.1 7.1a2.1 2.1 0 0 1-3-3l7.1-7.1a6 6 0 0 1 7.9-7.9z"/>
            </svg>
        `,

        resolved: `
            <svg width="19"
                 height="19"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="2.5"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                <path d="m5 12 4 4L19 6"/>
            </svg>
        `

    };


    // =====================================
    // MAP VARIABLES
    // =====================================

    let map = null;
    let markerGroup = null;
    let userMarker = null;
    let selectedIssueId = null;

    const markers = new Map();


    // =====================================
    // INITIALIZE MAP
    // =====================================

    function initializeMap() {

        if (typeof L === "undefined") {

            mapMessage.textContent =
                "Map unavailable. Please check your internet connection.";

            currentLocationBtn.disabled = true;

            return;

        }

        try {

            map = L.map("exploreMap", {
                zoomControl: true
            }).setView([10.9601, 78.0766], 10);

            const tileLayer = L.tileLayer(

                "https://tile.openstreetmap.org/{z}/{x}/{y}.png",

                {
                    maxZoom: 19,

                    attribution:
                        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                }

            );

            tileLayer.addTo(map);

            tileLayer.on("tileerror", function () {

                mapMessage.textContent =
                    "Some map tiles could not be loaded.";

            });

            tileLayer.on("load", function () {

                if (
                    mapMessage.textContent ===
                    "Some map tiles could not be loaded."
                ) {

                    mapMessage.textContent = "";

                }

            });

            L.control.scale({
                imperial: false,
                metric: true
            }).addTo(map);

            markerGroup = L.featureGroup().addTo(map);

            window.addEventListener("resize", function () {

                if (map) {
                    map.invalidateSize();
                }

            });

            requestAnimationFrame(function () {

                if (map) {
                    map.invalidateSize();
                }

            });

        } catch (error) {

            map = null;
            markerGroup = null;

            currentLocationBtn.disabled = true;

            mapMessage.textContent =
                "The map could not be initialized.";

            console.error(error);

        }

    }


    // =====================================
    // CREATE PROGRESS TIMELINE
    // =====================================

    function createTimeline(complaint) {

        const timeline = document.createElement("div");

        timeline.className = "cf-card-timeline";

        timeline.setAttribute(
            "aria-label",
            "Complaint progress: " +
            statusNames[complaint.status]
        );

        if (complaint.status === "rejected") {
            timeline.textContent = "Complaint rejected";
            return timeline;
        }
        const currentStage = complaint.stage ?? stageNumbers[complaint.status];

        stageLabels.forEach(function (label, index) {

            const stage = document.createElement("div");

            stage.className = "cf-timeline-stage";

            if (index < currentStage) {

                stage.classList.add("complete");

            }

            if (index === currentStage) {

                stage.classList.add("current");

                stage.setAttribute(
                    "aria-current",
                    "step"
                );

            }

            const dot = document.createElement("span");

            dot.className = "cf-timeline-dot";

            dot.setAttribute("aria-hidden", "true");

            const stageLabel =
                document.createElement("span");

            stageLabel.className =
                "cf-timeline-label";

            stageLabel.textContent = label;

            stage.appendChild(dot);

            stage.appendChild(stageLabel);

            timeline.appendChild(stage);

        });

        return timeline;

    }


    // =====================================
    // CREATE ISSUE CARD
    // =====================================

    function createIssueCard(complaint) {

        const card = document.createElement("article");

        card.className = "cf-issue-card";

        card.dataset.issueId = complaint.id;

        if (selectedIssueId === complaint.id) {

            card.classList.add("selected");

        }


        // TOP ROW

        const topRow = document.createElement("div");

        topRow.className = "cf-card-top";


        // PHOTO ON LEFT

        const photo = document.createElement("div");

        photo.className = "cf-card-photo";

        const image = document.createElement("img");

        image.alt = complaint.categoryName;

        image.loading = "lazy";

        image.addEventListener("error", function () {

            const placeholder =
                document.createElement("span");

            placeholder.className =
                "cf-photo-placeholder";

            placeholder.textContent = "-";

            photo.replaceChildren(placeholder);

        });

        if (complaint.image) {
            image.src = complaint.image;
            photo.appendChild(image);
        } else {
            const placeholder = document.createElement("span");
            placeholder.className = "cf-photo-placeholder";
            placeholder.textContent = "-";
            photo.appendChild(placeholder);
        }


        // INFORMATION ON RIGHT

        const information =
            document.createElement("div");

        information.className = "cf-card-info";


        // TITLE

        const title = document.createElement("h3");

        title.className = "cf-card-title";

        title.textContent = complaint.title;


        // LOCATION

        const location = document.createElement("p");

        location.className = "cf-card-location";

        location.textContent = complaint.location;


        // PLAIN STATUS TEXT

        const status = document.createElement("p");

        status.className =
            "cf-card-status " + complaint.status;

        status.textContent =
            complaint.statusName || statusNames[complaint.status];


        // ADD DETAILS TO INFORMATION COLUMN

        information.appendChild(title);

        information.appendChild(location);

        information.appendChild(status);


        // DETAILS ARROW

        const detailsButton =
            document.createElement("button");

        detailsButton.type = "button";

        detailsButton.className = "cf-card-arrow";

        detailsButton.innerHTML = icons.arrow;

        detailsButton.setAttribute(
            "aria-label",
            "View details for " + complaint.title
        );

        detailsButton.addEventListener(
            "click",
            function (event) {

                event.stopPropagation();

                window.location.href =
                    "track.html?id=" +
                    encodeURIComponent(complaint.id);

            }
        );


        // ASSEMBLE TOP ROW

        topRow.appendChild(photo);

        topRow.appendChild(information);

        topRow.appendChild(detailsButton);


        // TIMELINE IS A SEPARATE ROW BELOW

        const timeline = createTimeline(complaint);

        card.appendChild(topRow);

        card.appendChild(timeline);


        // CLICK CARD TO FOCUS MAP

        card.addEventListener("click", function () {

            focusIssue(complaint.id);

        });

        return card;

    }


    // =====================================
    // RENDER ISSUE CARDS
    // =====================================

    function renderIssues(filteredComplaints) {

        issueList.replaceChildren();

        const count = filteredComplaints.length;

        issueCount.textContent =
            count + (count === 1
                ? " issue found"
                : " issues found");

        noIssues.hidden = count !== 0;

        filteredComplaints.forEach(function (complaint) {

            const card = createIssueCard(complaint);

            issueList.appendChild(card);

        });

    }


    // =====================================
    // CREATE MAP POPUP
    // =====================================

    function createPopup(complaint) {

        const popup = document.createElement("div");

        popup.className = "cf-map-popup";

        const title = document.createElement("h3");

        title.textContent = complaint.title;

        const location = document.createElement("p");

        location.textContent = complaint.location;

        const status = document.createElement("p");

        status.textContent =
            complaint.statusName || statusNames[complaint.status];

        const link = document.createElement("a");

        link.href =
            "track.html?id=" +
            encodeURIComponent(complaint.id);

        link.textContent = "View issue details";

        popup.appendChild(title);

        popup.appendChild(location);

        popup.appendChild(status);

        popup.appendChild(link);

        return popup;

    }


    // =====================================
    // CREATE MAP MARKER ICON
    // =====================================

    function createMarkerIcon(status) {
        if (status === "rejected") status = "submitted";

        return L.divIcon({

            className: "cf-marker",

            html: `
                <div class="cf-marker-pin ${status}">
                    ${icons[status]}
                </div>
            `,

            iconSize: [32, 36],

            iconAnchor: [16, 36],

            popupAnchor: [0, -34]

        });

    }


    // =====================================
    // RENDER MAP MARKERS
    // =====================================

    function renderMarkers(filteredComplaints) {

        if (!map || !markerGroup) {

            return;

        }

        markerGroup.clearLayers();

        markers.clear();

        filteredComplaints.forEach(function (complaint) {
            if (!Number.isFinite(complaint.latitude) || !Number.isFinite(complaint.longitude)
                || Math.abs(complaint.latitude) > 90 || Math.abs(complaint.longitude) > 180) return;

            const marker = L.marker(

                [
                    complaint.latitude,
                    complaint.longitude
                ],

                {
                    icon: createMarkerIcon(
                        complaint.status
                    ),

                    title: complaint.title,

                    alt: complaint.title
                }

            );

            marker.bindPopup(
                createPopup(complaint)
            );

            marker.on("click", function () {

                highlightCard(complaint.id, true);

            });

            marker.addTo(markerGroup);

            markers.set(complaint.id, marker);

        });

        map.invalidateSize();

        if (markers.size === 1) {
    map.setView(markers.values().next().value.getLatLng(), 14);
} else if (markers.size > 1) {
    map.fitBounds(markerGroup.getBounds(), {
        padding: [45, 45],
        maxZoom: 15
    });
}

mapMessage.textContent =
    filteredComplaints.length > markers.size
    ? "Some complaints have no saved GPS coordinates."
    : "";

    }


    // =====================================
    // HIGHLIGHT SELECTED ISSUE
    // =====================================

    function highlightCard(issueId, scrollToCard) {

        selectedIssueId = issueId;

        const cards = issueList.querySelectorAll(
            ".cf-issue-card"
        );

        cards.forEach(function (card) {

            const isSelected =
                card.dataset.issueId === issueId;

            card.classList.toggle(
                "selected",
                isSelected
            );

            if (isSelected && scrollToCard) {

                const listRect =
                    issueList.getBoundingClientRect();

                const cardRect =
                    card.getBoundingClientRect();

                if (
                    cardRect.top < listRect.top ||
                    cardRect.bottom > listRect.bottom
                ) {

                    issueList.scrollTo({

                        top:
                            issueList.scrollTop +
                            cardRect.top -
                            listRect.top,

                        behavior: "smooth"

                    });

                }

            }

        });

    }


    // =====================================
    // FOCUS ISSUE ON MAP
    // =====================================

    function focusIssue(issueId) {

        highlightCard(issueId, false);

        if (!map) {

            return;

        }

        const marker = markers.get(issueId);

        if (!marker) {

            return;

        }

        map.setView(
            marker.getLatLng(),
            16
        );

        marker.openPopup();

    }


    // =====================================
    // STATISTICS
    // =====================================

    function formatIssueCount(count) {

        return count +
            (count === 1 ? " issue" : " issues");

    }

    function updateStatistics(filteredComplaints) {

        const resolved = filteredComplaints.filter(
            function (complaint) {

                return complaint.status === "resolved";

            }
        ).length;

        const progress = filteredComplaints.filter(
            function (complaint) {

                return complaint.status === "progress";

            }
        ).length;

        const reported = filteredComplaints.filter(
            function (complaint) {

                return complaint.status === "submitted";

            }
        ).length;

        resolvedCount.textContent =
            formatIssueCount(resolved);

        progressCount.textContent =
            formatIssueCount(progress);

        reportedCount.textContent =
            formatIssueCount(reported);

    }


    // =====================================
    // SEARCH, FILTER AND SORT
    // =====================================

    function applyFilters() {

        const searchValue =
            searchInput.value.trim().toLowerCase();

        const categoryValue =
            categoryFilter.value;

        const statusValue =
            statusFilter.value;

        const sortValue =
            sortFilter.value;

        const filteredComplaints = complaints.filter(
            function (complaint) {

                const searchableText = [

                    complaint.id,

                    complaint.title,

                    complaint.location,

                    complaint.categoryName,

                    statusNames[complaint.status]

                ].join(" ").toLowerCase();

                const matchesSearch =
                    searchableText.includes(searchValue);

                const matchesCategory =
                    categoryValue === "all" ||
                    complaint.category === categoryValue;

                const matchesStatus =
                    statusValue === "all" ||
                    complaint.status === statusValue;

                return (
                    matchesSearch &&
                    matchesCategory &&
                    matchesStatus
                );

            }
        );

        filteredComplaints.sort(
            function (first, second) {

                if (sortValue === "oldest") {

                    return first.date.localeCompare(
                        second.date
                    );

                }

                return second.date.localeCompare(
                    first.date
                );

            }
        );

        if (
            !filteredComplaints.some(function (complaint) {

                return complaint.id === selectedIssueId;

            })
        ) {

            selectedIssueId = null;

        }

        renderIssues(filteredComplaints);

        renderMarkers(filteredComplaints);

        updateStatistics(filteredComplaints);

    }


    // =====================================
    // FILTER EVENTS
    // =====================================

    searchInput.addEventListener(
        "input",
        applyFilters
    );

    categoryFilter.addEventListener(
        "change",
        applyFilters
    );

    statusFilter.addEventListener(
        "change",
        applyFilters
    );

    sortFilter.addEventListener(
        "change",
        applyFilters
    );


    // =====================================
    // CLEAR FILTERS
    // =====================================

    resetFilters.addEventListener("click", function () {

        searchInput.value = "";

        categoryFilter.value = "all";

        statusFilter.value = "all";

        sortFilter.value = "newest";

        selectedIssueId = null;

        applyFilters();

    });


    // =====================================
    // CURRENT LOCATION
    // =====================================

    currentLocationBtn.addEventListener(
        "click",
        function () {

            if (!map) {

                return;

            }

            if (!navigator.geolocation) {

                mapMessage.textContent =
                    "Location detection is not supported by your browser.";

                return;

            }

            currentLocationBtn.disabled = true;

            mapMessage.textContent =
                "Detecting your location...";

            navigator.geolocation.getCurrentPosition(

                function (position) {

                    const lat =
                        position.coords.latitude;

                    const lon =
                        position.coords.longitude;

                    if (userMarker) {

                        map.removeLayer(userMarker);

                    }

                    userMarker = L.circleMarker(

                        [lat, lon],

                        {
                            radius: 9,
                            color: "#FFFFFF",
                            weight: 3,
                            fillColor: "#2563EB",
                            fillOpacity: 1
                        }

                    ).addTo(map);

                    userMarker.bindPopup(
                        "Your current location"
                    );

                    map.setView([lat, lon], 14);

                    userMarker.openPopup();

                    mapMessage.textContent =
                        "Current location detected successfully.";

                    currentLocationBtn.disabled = false;

                },

                function (error) {

                    if (error.code === 1) {

                        mapMessage.textContent =
                            "Location permission denied.";

                    } else if (error.code === 3) {

                        mapMessage.textContent =
                            "Location detection timed out. Please try again.";

                    } else {

                        mapMessage.textContent =
                            "Unable to detect your current location.";

                    }

                    currentLocationBtn.disabled = false;

                },

                {
                    enableHighAccuracy: true,
                    timeout: 15000,
                    maximumAge: 0
                }

            );

        }
    );


    // =====================================
    // INITIALIZE PAGE
    // =====================================

    initializeMap();

    applyFilters();
    const notice = document.createElement("p");
    notice.setAttribute("role", "status");
    issueCount.after(notice);
    notice.textContent = "Loading complaints...";
    (async () => {
        try {
            const user = (await CivicFixAPI.me()).data;
            const endpoint = { CITIZEN:"/complaints/my", ADMIN:"/complaints", DEPARTMENT:"/complaints/department" }[user.role];
            if (!endpoint) throw new Error("Unsupported account role.");
            const data = (await CivicFixAPI.get(endpoint)).data;
            complaints = data.map(CivicFixComplaintData.explore);
            categoryFilter.replaceChildren(new Option("Category", "all"));
            const categories = new Map(complaints.map(c => [c.category, c.categoryName]));
            for (const [id, name] of categories) categoryFilter.add(new Option(name,id));
            notice.textContent = "";
            applyFilters();
        } catch (error) {
            notice.textContent = error.status === 401 ? "Sign in to explore complaints you have access to. " : error.message;
            if (error.status === 401) {
                const link = document.createElement("a");
                link.href = "login.html";
                link.textContent = "Sign in";
                notice.append(link);
            }
            noIssues.hidden = true;
        }
    })();
});

