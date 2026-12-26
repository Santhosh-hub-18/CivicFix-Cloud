
// Select HTML elements

const trackForm = document.getElementById("trackForm");
const complaintId = document.getElementById("complaintId");
const searchMessage = document.getElementById("searchMessage");
const emptyState = document.getElementById("emptyState");
const trackingResult = document.getElementById("trackingResult");

const mapStatus = document.getElementById("mapStatus");
const mapDescription = document.getElementById("mapDescription");
const currentLocationBtn = document.getElementById("currentLocationBtn");


let searchVersion = 0;

// Complaint lifecycle

const stages = [

    "Report submitted",
    "Report verified",
    "Department assigned",
    "Work in progress",
    "Resolution verification",
    "Resolved"

];


// Map variables

let complaintMap = null;
let complaintMarker = null;
let userMarker = null;


// Initialize interactive map

if (typeof L !== "undefined") {

    complaintMap = L.map("complaintMap").setView(
        [10.9601, 78.0766],
        12
    );

    const tileLayer = L.tileLayer(

        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",

        {
            maxZoom: 19,

            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }

    );

    tileLayer.on("tileerror", function () {

        mapStatus.textContent =
            "Some map tiles could not load. Check your internet connection.";

    });

    tileLayer.addTo(complaintMap);

    window.addEventListener("load", function () {

        complaintMap.invalidateSize();

    });

    window.addEventListener("resize", function () {

        complaintMap.invalidateSize();

    });

} else {

    mapStatus.textContent =
        "Map unavailable. Check your internet connection.";

    currentLocationBtn.disabled = true;

}


// Fetch only records the backend authorizes for this session.
trackForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const version = ++searchVersion;
    const id = complaintId.value.trim();
    trackingResult.hidden = true;
    clearComplaintMarker();
    document.getElementById("feedbackPanel").hidden = true;
    if (!/^[1-9][0-9]{0,18}$/.test(id) || !Number.isSafeInteger(Number(id))) {
        searchMessage.textContent = "Enter the numeric complaint ID, for example 3.";
        return;
    }
    searchMessage.textContent = "Loading complaint...";
    try {
        const item = (await CivicFixAPI.get("/complaints/" + id)).data;
        const [history, images, profile] = await Promise.all([
            CivicFixAPI.get("/complaints/" + id + "/history"),
            CivicFixAPI.get("/images/complaint/" + id),
            CivicFixAPI.me()
        ]);
        if (version !== searchVersion) return;
        displayComplaint(CivicFixComplaintData.tracking(item, history.data, images.data));
        searchMessage.textContent = "";
        if (profile.data.role === "CITIZEN" &&
            String(profile.data.id) === String(item.citizenId) &&
            ["RESOLVED","CLOSED"].includes(item.status)) {
            try {
                const already = (await CivicFixAPI.get("/feedback/complaint/" + id)).data;
                if (version !== searchVersion) return;
                setupFeedback(id, already);
            } catch (error) {
                if (version === searchVersion) searchMessage.textContent = "Feedback status unavailable: " + error.message;
            }
        }
    } catch (error) {
        if (version !== searchVersion) return;
        if (error.status === 401) {
            searchMessage.replaceChildren(document.createTextNode("Sign in to track your complaint. "));
            const link = document.createElement("a");
            link.href = "login.html";
            link.textContent = "Sign in";
            searchMessage.append(link);
        } else {
            searchMessage.textContent = [400,403,404].includes(error.status)
                ? "Complaint not found or you do not have permission to view it."
                : error.message;
        }
    }
});
complaintId.addEventListener("input", function () {
    ++searchVersion;
    searchMessage.textContent = "";
    trackingResult.hidden = true;
    document.getElementById("feedbackPanel").hidden = true;
    clearComplaintMarker();
});

const feedbackForm = document.getElementById("feedbackForm");
let feedbackId = null;
function setupFeedback(id, already) {
    feedbackId = id;
    document.getElementById("feedbackPanel").hidden = false;
    feedbackForm.reset();
    feedbackForm.hidden = Boolean(already);
    document.getElementById("feedbackMessage").textContent = already
        ? "Feedback already submitted. Thank you." : "";
}
feedbackForm.addEventListener("submit", async event => {
    event.preventDefault();
    const id = feedbackId;
    const version = searchVersion;
    const button = feedbackForm.querySelector("button");
    if (!id || button.disabled) return;
    button.disabled = true;
    const message = document.getElementById("feedbackMessage");
    try {
        await CivicFixAPI.post("/feedback", {
            complaintId: Number(id), rating: Number(document.getElementById("feedbackRating").value),
            comment: document.getElementById("feedbackComment").value.trim()
        });
        if (version === searchVersion) {
            feedbackForm.hidden = true;
            message.textContent = "Feedback submitted successfully. Thank you.";
        }
    } catch (error) {
        if (version === searchVersion) message.textContent = error.message;
    } finally { button.disabled = false; }
});


// Display complaint information

function displayComplaint(complaint) {

    emptyState.hidden = true;

    setText("resultId", complaint.id);
    setText("resultTitle", complaint.title);
    setText("resultLocation", complaint.location);
    setText("resultCategory", complaint.category);
    setText("resultDate", complaint.reportedDate);
    setText("resultDepartment", complaint.department);
    setText("resultPriority", complaint.priority);
    setText("resultDescription", complaint.description);

    setText("departmentName", complaint.department);
    setText("estimatedDate", complaint.estimatedDate);
    setText("updateDate", complaint.updateDate);
    setText("latestUpdate", complaint.latestUpdate);

    const status = document.getElementById("resultStatus");

    status.textContent = complaint.status;

    status.className =
        "status-badge " + complaint.statusClass;

    displayTimeline(complaint);

    displayImages(complaint.images);

    trackingResult.hidden = false;

    showComplaintOnMap(complaint);

}


// Helper function

function setText(elementId, value) {

    document.getElementById(elementId).textContent = value;

}


// Actual status history, including returned tasks and progress notes.
function displayTimeline(complaint) {
    const timeline = document.getElementById("progressTimeline");
    timeline.replaceChildren();
    complaint.history.forEach((entry, index) => {
        const step = document.createElement("div");
        step.className = "timeline-step " + (index === complaint.history.length - 1 ? "active" : "completed");
        const marker = document.createElement("span");
        marker.className = "timeline-marker";
        marker.textContent = index === complaint.history.length - 1 ? "•" : "✓";
        const content = document.createElement("div");
        content.className = "timeline-content";
        const title = document.createElement("h3");
        title.textContent = CivicFixComplaintData.label(entry.newStatus);
        const date = document.createElement("p");
        date.textContent = CivicFixComplaintData.date(entry.changedAt);
        content.append(title, date);
        if (entry.remarks) {
            const note = document.createElement("p");
            note.textContent = entry.remarks;
            content.append(note);
        }
        step.append(marker, content);
        timeline.append(step);
    });
}


// Display complaint photographs

function displayImages(images) {

    const imageContainer =
        document.getElementById("resultImages");

    imageContainer.replaceChildren();

    if (images.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "No photographs available.";

        imageContainer.appendChild(message);

        return;

    }

    images.forEach(function (source, index) {

        const image = document.createElement("img");

        image.src = source;

        image.alt = "Issue photograph " + (index + 1);

        image.addEventListener("error", function () {

            const message = document.createElement("p");

            message.textContent =
                "Photograph unavailable.";

            image.replaceWith(message);

        });

        imageContainer.appendChild(image);

    });

}


// Clear previous complaint marker

function clearComplaintMarker() {

    if (complaintMap && complaintMarker) {

        complaintMap.removeLayer(complaintMarker);

        complaintMarker = null;

    }

    mapDescription.textContent =
        "Search a complaint to view its location.";

    if (complaintMap) {

        mapStatus.textContent =
            "Interactive location map";

    } else {

        mapStatus.textContent =
            "Map unavailable. Check your internet connection.";

    }

}


// Display complaint location on map

function showComplaintOnMap(complaint) {

    if (!complaintMap) {

        return;

    }

    clearComplaintMarker();

    const coordinates = [

        complaint.latitude,
        complaint.longitude

    ];

    if (

        !Number.isFinite(coordinates[0]) ||

        !Number.isFinite(coordinates[1]) ||

        Math.abs(coordinates[0]) > 90 ||

        Math.abs(coordinates[1]) > 180

    ) {

        mapStatus.textContent =
            "Complaint coordinates are unavailable.";

        return;

    }

    complaintMarker = L.marker(coordinates)
        .addTo(complaintMap);


    // Create marker popup

    const popup = document.createElement("div");

    popup.className = "map-popup";

    const heading = document.createElement("h3");

    heading.textContent = complaint.title;

    const location = document.createElement("p");

    location.textContent = complaint.location;

    const status = document.createElement("p");

    status.textContent =
        "Status: " + complaint.status;

    popup.appendChild(heading);
    popup.appendChild(location);
    popup.appendChild(status);

    complaintMarker.bindPopup(popup);

    complaintMap.invalidateSize();

    complaintMap.setView(coordinates, 16);

    complaintMarker.openPopup();

    mapDescription.textContent = complaint.location;

    mapStatus.textContent =
        "Showing reported location for " + complaint.id;

}


// Detect user's current location

currentLocationBtn.addEventListener("click", function () {

    if (!complaintMap) {

        return;

    }

    if (!navigator.geolocation) {

        mapStatus.textContent =
            "Your browser does not support location detection.";

        return;

    }

    currentLocationBtn.disabled = true;

    mapStatus.textContent =
        "Detecting your location...";

    navigator.geolocation.getCurrentPosition(

        function (position) {

            const userCoordinates = [

                position.coords.latitude,
                position.coords.longitude

            ];

            if (userMarker) {

                complaintMap.removeLayer(userMarker);

            }

            userMarker = L.circleMarker(

                userCoordinates,

                {
                    radius: 9,
                    color: "#FFFFFF",
                    weight: 3,
                    fillColor: "#2563EB",
                    fillOpacity: 1
                }

            ).addTo(complaintMap);

            userMarker.bindPopup("Your current location");

            complaintMap.setView(userCoordinates, 15);

            userMarker.openPopup();

            mapStatus.textContent =
                "Your current location is displayed.";

            currentLocationBtn.disabled = false;

        },

        function (error) {

            if (error.code === 1) {

                mapStatus.textContent =
                    "Location permission denied.";

            } else if (error.code === 3) {

                mapStatus.textContent =
                    "Location detection timed out. Please try again.";

            } else {

                mapStatus.textContent =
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

});


// Smoothly scroll to complaint details


// Floating complaint details arrow

const scrollDetailsBtn =
    document.getElementById("scrollDetailsBtn");


// Control arrow visibility

function updateScrollArrow() {

    if (trackingResult.hidden) {

        scrollDetailsBtn.hidden = true;
        return;

    }

    const resultPosition =
        trackingResult.getBoundingClientRect();

    scrollDetailsBtn.hidden =
        resultPosition.top <= 100;

}


// Detect successful complaint search

const scrollResultObserver =
    new MutationObserver(updateScrollArrow);

scrollResultObserver.observe(trackingResult, {

    attributes: true,
    attributeFilter: ["hidden"]

});


// Update arrow when the user scrolls

window.addEventListener(
    "scroll",
    updateScrollArrow,
    { passive: true }
);

window.addEventListener(
    "resize",
    updateScrollArrow
);


// Scroll to complaint details

scrollDetailsBtn.addEventListener("click", function () {

    trackingResult.scrollIntoView({

        behavior: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches ? "instant" : "smooth",

        block: "start"

    });

});


// Initial visibility

updateScrollArrow();
// Automatically track complaints opened from Explore

const urlParams = new URLSearchParams(
    window.location.search
);

const selectedComplaintId = urlParams.get("id");

if (selectedComplaintId) {

    complaintId.value = selectedComplaintId;

    trackForm.requestSubmit();

}
