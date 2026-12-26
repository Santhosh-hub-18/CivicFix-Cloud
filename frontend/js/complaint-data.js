/* Shared API record mappings. No sample records. */
window.CivicFixComplaintData = (() => {
    const label = value => ({SUBMITTED:"Submitted",UNDER_REVIEW:"Under review",VERIFIED:"Verified",ASSIGNED:"Assigned",IN_PROGRESS:"In progress",COMPLETION_SUBMITTED:"Awaiting approval",RESOLVED:"Resolved",REJECTED:"Rejected",CLOSED:"Closed"}[value] || String(value || "Not available"));
    const group = s => ["RESOLVED","CLOSED"].includes(s) ? "resolved" : s === "REJECTED" ? "rejected" : ["ASSIGNED","IN_PROGRESS","COMPLETION_SUBMITTED"].includes(s) ? "progress" : "submitted";
    const date = value => {
        if (!value) return "Not available";
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? "Not available" : d.toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
    };
    const tracking = (r,history,images) => {
        const sorted = [...history].sort((a,b) => String(a.changedAt).localeCompare(String(b.changedAt)) || a.id-b.id);
        if (!sorted.length) sorted.push({newStatus:r.status,changedAt:r.updatedAt || r.createdAt});
        const latest = sorted.at(-1);
        return {
            id:String(r.id), title:r.title, category:r.categoryName || "Not specified",
            location:r.address || "Not available", latitude:r.latitude,longitude:r.longitude,
            reportedDate:date(r.createdAt), department:r.departmentName || "Not assigned",
            priority:label(r.priority), status:label(r.status),
            statusClass:"status-"+({submitted:"pending",rejected:"pending",resolved:"resolved",progress:"progress"}[group(r.status)]),
            description:r.description || "No description", estimatedDate:group(r.status)==="resolved"?"Completed":"Not available",
            updateDate:date(latest.changedAt), latestUpdate:latest.remarks || label(latest.newStatus),
            images:images.map(i=>"/api/images/"+encodeURIComponent(i.id)),history:sorted
        };
    };
    const explore = r => ({id:String(r.id),title:r.title,category:String(r.categoryId),categoryName:r.categoryName || "Not specified",location:r.address || "Not available",latitude:r.latitude,longitude:r.longitude,date:r.createdAt || "",status:group(r.status),statusName:label(r.status),stage:({SUBMITTED:0,UNDER_REVIEW:0,VERIFIED:1,ASSIGNED:1,IN_PROGRESS:2,COMPLETION_SUBMITTED:2,RESOLVED:3,CLOSED:3,REJECTED:0}[r.status] ?? 0),image:null});
    return {label,group,date,tracking,explore};
})();

