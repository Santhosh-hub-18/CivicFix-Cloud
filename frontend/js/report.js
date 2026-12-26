
const reportForm = document.getElementById("reportForm");

const panels = document.querySelectorAll(".wizard-panel");
const indicators = document.querySelectorAll(".step-indicator");

const issueCategory = document.getElementById("issueCategory");
const issueTitle = document.getElementById("issueTitle");
const description = document.getElementById("description");
const characterCount = document.getElementById("characterCount");

const issueImages = document.getElementById("issueImages");
const imagePreview = document.getElementById("imagePreview");
const uploadMessage = document.getElementById("uploadMessage");
const uploadHint = document.getElementById("uploadHint");
const uploadArea = document.getElementById("uploadArea");

const address = document.getElementById("address");
const city = document.getElementById("city");
const pinCode = document.getElementById("pinCode");

const locationBtn = document.getElementById("locationBtn");
const locationMessage = document.getElementById("locationMessage");

const latitude = document.getElementById("latitude");
const longitude = document.getElementById("longitude");

const formMessage = document.getElementById("formMessage");

let currentStep = 0;
let selectedImages = [];
let locationRequestVersion = 0;

const MAX_IMAGES = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = [
    "image/jpeg",
    "image/png"
];


// STEP NAVIGATION

function showStep(step, scroll = true) {

    currentStep = step;

    panels.forEach(function (panel, index) {

        panel.hidden = index !== step;

    });

    indicators.forEach(function (indicator, index) {

        indicator.classList.toggle("active", index === step);
        indicator.classList.toggle("completed", index < step);

        const circle = indicator.querySelector(".step-circle");

        circle.textContent = index < step ? "✓" : index + 1;

        if (index === step) {

            indicator.setAttribute("aria-current", "step");

        } else {

            indicator.removeAttribute("aria-current");

        }

    });

    formMessage.textContent = "";
    formMessage.classList.remove("success");

    if (step === 2) showLocationMap();

    if (step === 3) {

        updateReview();

    }

    if (scroll) {

        reportForm.scrollIntoView({

            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches ? "instant" : "smooth",

            block: "start"

        });

    }

}


// VALIDATE CURRENT STEP

function validateStep(step) {

    if (step === 2 && locationBtn.disabled) {

        locationMessage.textContent =
            "Please wait for location detection to finish.";

        return false;

    }

    if (step === 2 && proposedPin && !pinConfirmed) {
        locationStatus("Confirm the pin or remove it to continue with a text address.");
        return false;
    }

    const fields = panels[step].querySelectorAll(
        "input:not([type='hidden']):not([type='file']), select, textarea"
    );

    for (const field of fields) {

        if (field.required && field.value.trim() === "") {

            field.setCustomValidity(
                "Please complete this required field."
            );

            field.reportValidity();
            field.setCustomValidity("");

            return false;

        }

        if (!field.checkValidity()) {

            field.reportValidity();

            return false;

        }

    }

    return true;

}


// NEXT BUTTONS

document.querySelectorAll(".next-btn").forEach(function (button) {

    button.addEventListener("click", function () {

        if (!validateStep(currentStep)) {

            return;

        }

        if (currentStep < panels.length - 1) {

            showStep(currentStep + 1);

        }

    });

});


// BACK BUTTONS

document.querySelectorAll(".back-btn").forEach(function (button) {

    button.addEventListener("click", function () {

        if (currentStep > 0) {

            showStep(currentStep - 1);

        }

    });

});


// DESCRIPTION COUNTER

description.addEventListener("input", function () {

    characterCount.textContent =
        description.value.length + " / 1000 characters";

});


// SHOW UPLOAD INSTRUCTIONS ONLY ON INTERACTION

uploadArea.addEventListener("click", function () {

    uploadHint.hidden = false;

});

issueImages.addEventListener("focus", function () {

    uploadHint.hidden = false;

});


// PHOTOGRAPH SELECTION

issueImages.addEventListener("change", function () {

    uploadHint.hidden = false;
    uploadMessage.textContent = "";

    const files = Array.from(issueImages.files);
    const errors = [];

    files.forEach(function (file) {

        if (!allowedTypes.includes(file.type)) {

            errors.push(
                "Only JPG and PNG images are allowed."
            );

            return;

        }

        if (file.size > MAX_FILE_SIZE) {

            errors.push(
                file.name + " exceeds the 5 MB limit."
            );

            return;

        }

        const duplicate = selectedImages.some(function (image) {

            return image.name === file.name &&
                   image.size === file.size &&
                   image.lastModified === file.lastModified;

        });

        if (duplicate) {

            errors.push(
                file.name + " is already selected."
            );

            return;

        }

        if (selectedImages.length >= MAX_IMAGES) {

            errors.push(
                "You can upload a maximum of 3 images."
            );

            return;

        }

        selectedImages.push(file);

    });

    uploadMessage.textContent =
        [...new Set(errors)].join(" ");

    issueImages.value = "";

    displayImages();

});


// PHOTOGRAPH PREVIEWS

function displayImages() {

    imagePreview.replaceChildren();

    selectedImages.forEach(function (file, index) {

        const previewItem = document.createElement("div");

        previewItem.className = "preview-item";

        const image = document.createElement("img");

        const imageURL = URL.createObjectURL(file);

        image.alt =
            "Selected issue photograph " + (index + 1);

        image.onload = function () {

            URL.revokeObjectURL(imageURL);

        };

        image.onerror = function () {

            URL.revokeObjectURL(imageURL);

            selectedImages = selectedImages.filter(
                function (selectedFile) {

                    return selectedFile !== file;

                }
            );

            uploadMessage.textContent =
                file.name + " could not be opened as an image.";

            displayImages();

        };

        image.src = imageURL;

        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.className = "remove-image";
        removeButton.textContent = "×";

        removeButton.setAttribute(
            "aria-label",
            "Remove photograph " + (index + 1)
        );

        removeButton.addEventListener("click", function () {

            selectedImages = selectedImages.filter(
                function (selectedFile) {

                    return selectedFile !== file;

                }
            );

            uploadMessage.textContent = "";

            displayImages();

        });

        previewItem.appendChild(image);
        previewItem.appendChild(removeButton);

        imagePreview.appendChild(previewItem);

    });

}


// LOCATION SELECTION: browser coordinates are suggestions, not confirmed locations.
const pinPanel = document.getElementById("locationPinPanel");
const pinMapElement = document.getElementById("reportLocationMap");
const pinInfo = document.getElementById("locationPinInfo");
const pinLookup = document.getElementById("locationPinLookup");
const pinConfirm = document.getElementById("locationPinConfirm");
const pinClear = document.getElementById("locationPinClear");
let locationMap, locationMarker, accuracyCircle, proposedPin;
let pinConfirmed = false;
let lastLookup = 0;

function locationStatus(message, success = false) {
    locationMessage.classList.toggle("success", success);
    locationMessage.textContent = message;
}

function invalidatePin() {
    latitude.value = "";
    longitude.value = "";
    pinConfirmed = false;
}

function refreshPinControls() {
    pinConfirm.disabled = !proposedPin || locationBtn.disabled;
    pinLookup.disabled = !proposedPin || locationBtn.disabled;
    pinClear.disabled = !proposedPin && !locationBtn.disabled;
}

function showLocationMap() {
    if (typeof L === "undefined") {
        pinPanel.hidden = true;
        locationBtn.disabled = false;
        locationStatus("Map unavailable. Enter the address manually; no coordinates will be saved.");
        return false;
    }
    if (!locationMap) {
        locationMap = L.map(pinMapElement).setView([10.9, 78.3], 7);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(locationMap);
        locationMap.on("click", event => {
            locationRequestVersion++;
            locationBtn.disabled = false;
            selectPin(event.latlng.lat, event.latlng.lng, null);
            locationStatus("Pin selected. Check the address, then confirm the pin.");
        });
    }
    pinPanel.hidden = false;
    requestAnimationFrame(() => locationMap.invalidateSize());
    return true;
}

function selectPin(lat, lon, accuracy) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
        Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    invalidatePin();
    proposedPin = {lat, lon, accuracy};
    if (locationMarker) locationMarker.setLatLng([lat, lon]);
    else locationMarker = L.marker([lat, lon], {draggable: true}).addTo(locationMap)
        .on("dragend", event => {
            const point = event.target.getLatLng();
            locationRequestVersion++;
            locationBtn.disabled = false;
            selectPin(point.lat, point.lng, null);
            locationStatus("Pin moved. Check the address, then confirm the pin.");
        });
    if (accuracyCircle) {
        accuracyCircle.remove();
        accuracyCircle = null;
    }
    if (accuracy !== null && Number.isFinite(accuracy) && accuracy > 0) {
        accuracyCircle = L.circle([lat, lon], {
            radius: accuracy, color: "#14866f", fillOpacity: 0.12
        }).addTo(locationMap);
    }
    const estimate = accuracy === null ? "Manually selected pin."
        : Number.isFinite(accuracy)
            ? "Browser estimated accuracy: " + Math.round(accuracy) + " m."
            : "Browser location accuracy is unknown.";
    pinInfo.textContent = estimate + " Verify the position on the map. No coordinates are attached until you confirm.";
    refreshPinControls();
}

async function lookupPinAddress() {
    if (!proposedPin || locationBtn.disabled) return;
    if (Date.now() - lastLookup < 1200) {
        locationStatus("Please wait a moment before requesting another address.");
        return;
    }
    lastLookup = Date.now();
    const requestVersion = ++locationRequestVersion;
    const {lat, lon} = proposedPin;
    invalidatePin();
    locationBtn.disabled = true;
    refreshPinControls();
    locationStatus("Looking up the selected address...");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const url = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=" +
            encodeURIComponent(lat) + "&lon=" + encodeURIComponent(lon);
        const response = await fetch(url, {signal: controller.signal});
        if (!response.ok) throw new Error("Address lookup failed");
        const data = await response.json();
        if (requestVersion !== locationRequestVersion) return;
        const d = data.address;
        if (!d) throw new Error("Address unavailable");
        const street = d.road || d.pedestrian || d.residential || d.footway || d.service || "";
        const locality = d.neighbourhood || d.suburb || d.hamlet || d.quarter || d.city_district || "";
        address.value = [...new Set([d.house_number, street, locality].filter(Boolean))].join(", ");
        city.value = d.city || d.town || d.village || d.municipality || "";
        const pin = String(d.postcode || "").trim();
        pinCode.value = /^[1-9][0-9]{5}$/.test(pin) ? pin : "";
        locationStatus("Suggested address loaded. Correct it if needed and confirm the map pin.");
    } catch (error) {
        if (requestVersion === locationRequestVersion) {
            locationStatus("Address lookup unavailable. Enter the correct address manually, then confirm the pin.");
        }
    } finally {
        clearTimeout(timeout);
        if (requestVersion === locationRequestVersion) {
            locationBtn.disabled = false;
            refreshPinControls();
        }
    }
}

[address, city, pinCode].forEach(field => field.addEventListener("input", () => {
    locationRequestVersion++;
    invalidatePin();
    locationBtn.disabled = false;
    refreshPinControls();
    locationStatus(proposedPin ? "Address edited. Check and confirm the map pin again." : "");
}));

locationBtn.addEventListener("click", () => {
    if (locationBtn.disabled || !showLocationMap()) return;
    if (!navigator.geolocation) {
        locationStatus("Browser location is unavailable. Select a pin on the map or enter an address manually.");
        return;
    }
    const version = ++locationRequestVersion;
    invalidatePin();
    locationBtn.disabled = true;
    refreshPinControls();
    locationStatus("Detecting your current location...");
    navigator.geolocation.getCurrentPosition(position => {
        if (version !== locationRequestVersion) return;
        locationBtn.disabled = false;
        const {latitude: lat, longitude: lon, accuracy} = position.coords;
        selectPin(lat, lon, accuracy);
        locationMap.setView([lat, lon], Number.isFinite(accuracy) && accuracy > 1000 ? 10 : 16);
        if (!Number.isFinite(accuracy) || accuracy > 250) {
            locationStatus("Approximate location only. Move the pin to the actual issue before confirming.");
        } else {
            locationStatus("Browser location suggested. Verify it on the map before confirming.");
        }
        // Never automatically attach or look up an unconfirmed browser location.
    }, () => {
        if (version !== locationRequestVersion) return;
        locationBtn.disabled = false;
        refreshPinControls();
        locationStatus("Could not detect your location. Select a pin manually or enter the address without a pin.");
    }, {enableHighAccuracy:true, timeout:15000, maximumAge:0});
});
pinLookup.addEventListener("click", lookupPinAddress);
pinConfirm.addEventListener("click", () => {
    if (!proposedPin || locationBtn.disabled) return;
    if (![address, city, pinCode].every(field => field.value.trim() && field.checkValidity())) {
        locationStatus("Complete the correct address, town and PIN code before confirming.");
        return;
    }
    latitude.value = String(proposedPin.lat);
    longitude.value = String(proposedPin.lon);
    pinConfirmed = true;
    locationStatus("Map pin confirmed. Check that it matches the address before submitting.", true);
    pinInfo.textContent = "Pin confirmed. Editing the address or moving the pin requires confirmation again.";
});
pinClear.addEventListener("click", () => {
    locationRequestVersion++;
    locationBtn.disabled = false;
    invalidatePin();
    proposedPin = null;
    if (locationMarker) { locationMarker.remove(); locationMarker = null; }
    if (accuracyCircle) { accuracyCircle.remove(); accuracyCircle = null; }
    refreshPinControls();
    pinInfo.textContent = "Click the map to mark the issue, or continue with a text address only.";
    locationStatus("No map pin attached. You may continue with your address.");
});
refreshPinControls();

// REVIEW AND SUBMIT

function updateReview() {

    document.getElementById("reviewCategory").textContent =
        issueCategory.options[issueCategory.selectedIndex].text;

    document.getElementById("reviewTitle").textContent =
        issueTitle.value.trim();

    document.getElementById("reviewDescription").textContent =
        description.value.trim();

    document.getElementById("reviewPhotos").textContent =

        selectedImages.length === 0

            ? "No photographs attached"

            : selectedImages.length +

              (selectedImages.length === 1

                  ? " photograph attached"

                  : " photographs attached");

    document.getElementById("reviewLocation").textContent =

        address.value.trim() + ", " +

        city.value.trim() + "\nPIN: " +

        pinCode.value.trim() +

        (latitude.value && longitude.value

            ? "\nConfirmed map location attached"

            : "");

}


// FINAL FORM VALIDATION

reportForm.noValidate = true;

reportForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    formMessage.classList.remove("success");
    formMessage.textContent = "";

    if (currentStep !== 3) {

        if (validateStep(currentStep)) {

            showStep(currentStep + 1);

        }

        return;

    }

    if (locationBtn.disabled) {

        formMessage.textContent =
            "Please wait for location detection to finish.";

        return;

    }

    if (proposedPin && !pinConfirmed) {
        showStep(2);
        locationStatus("Confirm the pin or remove it to continue with a text address.");
        return;
    }

    for (let step = 0; step < 3; step++) {

        const fields = panels[step].querySelectorAll(
            "input:not([type='hidden']):not([type='file']), select, textarea"
        );

        const invalidField = Array.from(fields).find(

            function (field) {

                return !field.checkValidity() ||

                    (field.required && field.value.trim() === "");

            }

        );

        if (invalidField) {

            showStep(step, false);

            validateStep(step);

            return;

        }

    }

    updateReview();

        if (reportBusy || complaintSaved) return;

    reportBusy = true;
    const submitButton = reportForm.querySelector('[type="submit"]');
    submitButton.disabled = true;

    formMessage.textContent = "Submitting complaint...";

    try {
        const response = await CivicFixAPI.post("/complaints", {
            title: issueTitle.value.trim(),
            description: description.value.trim(),
            categoryId: Number(issueCategory.value),
            address: [
                address.value.trim(),
                city.value.trim(),
                pinCode.value.trim()
            ].join(", "),
            latitude: latitude.value ? Number(latitude.value) : null,
            longitude: longitude.value ? Number(longitude.value) : null
        });

        const complaintId = response.data.id;
        complaintSaved = true;

        let failedUploads = 0;

        for (const file of selectedImages) {
            try {
                const data = new FormData();
                data.append("file", file);

                await CivicFixAPI.post(
                    `/images/complaint/${complaintId}`,
                    data
                );
            } catch (error) {
                failedUploads++;
                console.error(error);
            }
        }

        formMessage.classList.add("success");
        formMessage.textContent =
            `Complaint #${complaintId} submitted successfully.`;

        if (failedUploads) {
            alert(
                `Complaint saved. ${failedUploads} image upload(s) failed.`
            );
        }

        setTimeout(() => {
            location.replace("citizen-dashboard.html");
        }, 2000);

    } catch (error) {
        formMessage.textContent = error.message;

        if (!complaintSaved) {
            submitButton.disabled = false;
        }

        if (error.status === 401) {
            location.replace("login.html");
        }

    } finally {
        reportBusy = false;
    }

    // Future backend integration:
    // Send form fields and selectedImages using FormData.

});


// INITIALIZE

showStep(0, false);


let reportBusy = false;
let complaintSaved = false;

async function loadReportCategories() {

    const submitButton =
        reportForm.querySelector('[type="submit"]');

    submitButton.disabled = true;
    issueCategory.disabled = true;
    issueTitle.maxLength = 150;

    try {
        const profile = await CivicFixAPI.me();

        if (profile.data.role !== "CITIZEN") {
            throw new Error("Only citizens can submit complaints.");
        }

        const response = await CivicFixAPI.get("/categories/active");

        issueCategory.replaceChildren(
            new Option("Select a category", "")
        );

        for (const category of response.data) {
            issueCategory.add(
                new Option(category.name, category.id)
            );
        }

        if (!response.data.length) {
            throw new Error("No active categories available.");
        }

        issueCategory.disabled = false;
        submitButton.disabled = false;

    } catch (error) {
        alert(error.message);

        if (error.status === 401) {
            location.replace("login.html");
        }
    }
}

loadReportCategories();