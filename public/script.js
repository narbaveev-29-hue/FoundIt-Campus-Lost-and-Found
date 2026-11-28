const API = "/api";

let token = localStorage.getItem("token");


// LOAD AND DISPLAY ITEMS
async function loadItems() {
    const keyword = document.getElementById("searchInput").value;
    const category = document.getElementById("categoryFilter").value;
    const type = document.getElementById("typeFilter").value;

    const params = new URLSearchParams();

    if (keyword) params.append("keyword", keyword);
    if (category) params.append("category", category);
    if (type) params.append("type", type);

    try {
        const response = await fetch(`${API}/items?${params}`);
        const items = await response.json();

        const container = document.getElementById("itemsContainer");
        container.innerHTML = "";

        items.forEach(item => {
            container.innerHTML += `
                <div class="item-card">
                    ${item.imageUrl ? `<img src="${escapeHTML(item.imageUrl)}" alt="Item image">` : ""}
                    <span class="item-badge">${escapeHTML(item.type)}</span>
                    <h3>${escapeHTML(item.name)}</h3>
                    <p>${escapeHTML(item.description)}</p>
                    <p>📍 ${escapeHTML(item.location)}</p>
                    <p>Category: ${escapeHTML(item.category)}</p>
                    <p>Status: ${escapeHTML(item.status)}</p>
                    ${item.type === "Lost" ? "" : `
                        <button onclick="submitClaim('${item._id}')">Claim Item</button>
                    `}
                    <button onclick="findMatches('${item._id}')">Smart Match</button>
                </div>
            `;
        });

        if (items.length === 0) {
            container.innerHTML = "<p>No items found.</p>";
        }

    } catch (error) {
        console.log("Could not load items:", error);
    }
}


// BASIC HTML ESCAPING FOR DISPLAYED TEXT
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// REGISTER
document.getElementById("registerForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(this));

    try {
        const response = await fetch(`${API}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        document.getElementById("authMessage").textContent = result.message;

    } catch (error) {
        document.getElementById("authMessage").textContent = "Registration failed.";
    }
});


// LOGIN
document.getElementById("loginForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(this));

    try {
        const response = await fetch(`${API}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            document.getElementById("authMessage").textContent = result.message;
            return;
        }

        token = result.token;
        localStorage.setItem("token", token);

        document.getElementById("authMessage").textContent =
            `Welcome, ${result.user.name}!`;

        document.getElementById("logoutBtn").hidden = false;

        await loadDashboard();

    } catch (error) {
        document.getElementById("authMessage").textContent = "Login failed.";
    }
});


// LOGOUT
function logout() {
    localStorage.removeItem("token");
    token = null;

    document.getElementById("logoutBtn").hidden = true;
    document.getElementById("dashboard").hidden = true;
    document.getElementById("adminPanel").hidden = true;

    document.getElementById("myItems").innerHTML = "";
    document.getElementById("myClaims").innerHTML = "";

    document.getElementById("authMessage").textContent = "Logged out successfully!";
}


// REPORT ITEM
document.getElementById("reportForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!token) {
        document.getElementById("reportMessage").textContent =
            "Please login before reporting an item.";
        return;
    }

    const data = Object.fromEntries(new FormData(this));

    try {
        const response = await fetch(`${API}/items`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        document.getElementById("reportMessage").textContent = result.message;

        if (response.ok) {
            this.reset();
            loadItems();
            loadDashboard();
        }

    } catch (error) {
        document.getElementById("reportMessage").textContent =
            "Could not submit report.";
    }
});


// SMART MATCH
async function findMatches(id) {
    try {
        const response = await fetch(`${API}/items/${id}/matches`);
        const result = await response.json();

        if (!response.ok) {
            alert(result.message);
            return;
        }

        if (result.matches.length === 0) {
            alert("No possible matches found yet.");
            return;
        }

        const message = result.matches.map(item =>
            `${item.name} — ${item.matchScore}% match`
        ).join("\n");

        alert("Possible matches:\n\n" + message);

    } catch (error) {
        alert("Could not find matches.");
    }
}


// SUBMIT CLAIM
async function submitClaim(itemId) {
    if (!token) {
        alert("Please login to submit a claim.");
        return;
    }

    const message = prompt("Describe how you can identify this item:");

    if (message === null) return;

    try {
        const response = await fetch(`${API}/claims`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ itemId, message })
        });

        const result = await response.json();
        alert(result.message);

        if (response.ok) loadDashboard();

    } catch (error) {
        alert("Could not submit claim.");
    }
}


// LOAD USER DASHBOARD
async function loadDashboard() {
    if (!token) return;

    try {
        const headers = { "Authorization": `Bearer ${token}` };

        const [itemsResponse, claimsResponse, userResponse] = await Promise.all([
            fetch(`${API}/items/mine`, { headers }),
            fetch(`${API}/claims/mine`, { headers }),
            fetch(`${API}/auth/me`, { headers })
        ]);

        if (!itemsResponse.ok || !claimsResponse.ok || !userResponse.ok) {
            logout();
            return;
        }

        const items = await itemsResponse.json();
        const claims = await claimsResponse.json();
        const userData = await userResponse.json();

        document.getElementById("dashboard").hidden = false;

        document.getElementById("myItems").innerHTML = items.map(item => `
            <div class="item-card">
                <h3>${escapeHTML(item.name)}</h3>
                <p>${escapeHTML(item.type)} · ${escapeHTML(item.status)}</p>
                <p>${escapeHTML(item.location)}</p>
                <button onclick="editOwnItem('${item._id}')">Edit Report</button>
                <button onclick="deleteOwnItem('${item._id}')">Delete Report</button>
            </div>
        `).join("") || "<p>No reports yet.</p>";

        document.getElementById("myClaims").innerHTML = claims.map(claim => `
            <div class="item-card">
                <h3>${escapeHTML(claim.itemName)}</h3>
                <p>Claim status: ${escapeHTML(claim.status)}</p>
            </div>
        `).join("") || "<p>No claims yet.</p>";

        document.getElementById("logoutBtn").hidden = false;

        const isAdmin = userData.user.role === "admin";
        document.getElementById("adminPanel").hidden = !isAdmin;

        if (isAdmin) {
            loadAdminStats();
            loadAdminItems();
        }

    } catch (error) {
        console.log("Dashboard loading failed:", error);
    }
}


// ADMIN: VIEW ALL CLAIMS
async function loadAdminClaims() {
    try {
        const response = await fetch(`${API}/claims`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        const claims = await response.json();

        if (!response.ok) {
            alert(claims.message);
            return;
        }

        document.getElementById("adminClaims").innerHTML =
            claims.map(claim => `
                <div class="item-card">
                    <h3>${escapeHTML(claim.itemName)}</h3>
                    <p>Claimant: ${escapeHTML(claim.claimantName)}</p>
                    <p>Message: ${escapeHTML(claim.message)}</p>
                    <p>Status: ${escapeHTML(claim.status)}</p>
                    ${claim.status === "Pending" ? `
                        <button onclick="reviewClaim('${claim._id}', 'Approved')">Approve</button>
                        <button onclick="reviewClaim('${claim._id}', 'Rejected')">Reject</button>
                    ` : ""}
                </div>
            `).join("") || "<p>No claims yet.</p>";

    } catch (error) {
        alert("Could not load claims.");
    }
}


// ADMIN: LOAD DASHBOARD STATISTICS
async function loadAdminStats() {
    try {
        const response = await fetch(`${API}/items/admin/stats`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        const stats = await response.json();

        if (!response.ok) {
            alert(stats.message);
            return;
        }

        document.getElementById("adminStats").innerHTML = `
            <div class="item-card"><h3>${stats.totalItems}</h3><p>Total Items</p></div>
            <div class="item-card"><h3>${stats.lostItems}</h3><p>Lost Items</p></div>
            <div class="item-card"><h3>${stats.foundItems}</h3><p>Found Items</p></div>
            <div class="item-card"><h3>${stats.pendingClaims}</h3><p>Pending Claims</p></div>
            <div class="item-card"><h3>${stats.totalUsers}</h3><p>Registered Users</p></div>
            <div class="item-card"><h3>${stats.claimedItems}</h3><p>Claimed Items</p></div>
        `;

    } catch (error) {
        console.log("Could not load statistics:", error);
    }
}


// ADMIN: LOAD ALL REPORTED ITEMS
async function loadAdminItems() {
    try {
        const response = await fetch(`${API}/items/admin/all`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        const items = await response.json();

        if (!response.ok) {
            alert(items.message);
            return;
        }

        document.getElementById("adminItems").innerHTML = items.map(item => `
            <div class="item-card">
                <h3>${escapeHTML(item.name)}</h3>
                <p>${escapeHTML(item.type)} · ${escapeHTML(item.category)}</p>
                <p>Location: ${escapeHTML(item.location)}</p>
                <p>Status: ${escapeHTML(item.status)}</p>
                <button onclick="updateAdminItemStatus('${item._id}')">
                    Update Status
                </button>
            </div>
        `).join("") || "<p>No reports available.</p>";

    } catch (error) {
        console.log("Could not load admin reports:", error);
    }
}


// ADMIN: UPDATE ITEM STATUS
async function updateAdminItemStatus(id) {
    const status = prompt("Enter new status: Open, Claimed, or Resolved");

    if (status === null) return;

    if (!["Open", "Claimed", "Resolved"].includes(status)) {
        alert("Please enter Open, Claimed, or Resolved.");
        return;
    }

    try {
        const response = await fetch(`${API}/items/admin/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        const result = await response.json();
        alert(result.message);

        if (response.ok) {
            loadAdminItems();
            loadAdminStats();
            loadItems();
        }

    } catch (error) {
        alert("Could not update item status.");
    }
}


// ADMIN: APPROVE OR REJECT CLAIM
async function reviewClaim(id, status) {
    try {
        const response = await fetch(`${API}/claims/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        const result = await response.json();
        alert(result.message);

        if (response.ok) {
            loadAdminClaims();
            loadDashboard();
        }

    } catch (error) {
        alert("Could not update claim.");
    }
}


// USER: EDIT OWN REPORT
async function editOwnItem(id) {
    const name = prompt("Enter the updated item name:");
    if (name === null) return;

    const description = prompt("Enter the updated description:");
    if (description === null) return;

    const location = prompt("Enter the updated location:");
    if (location === null) return;

    if (!name.trim() || !description.trim() || !location.trim()) {
        alert("Fields cannot be empty.");
        return;
    }

    try {
        const response = await fetch(`${API}/items/${id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ name, description, location })
        });

        const result = await response.json();
        alert(result.message);

        if (response.ok) {
            loadDashboard();
            loadItems();
        }

    } catch (error) {
        alert("Could not edit report.");
    }
}


// USER: DELETE OWN REPORT
async function deleteOwnItem(id) {
    if (!confirm("Are you sure you want to delete this report?")) {
        return;
    }

    try {
        const response = await fetch(`${API}/items/${id}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();
        alert(result.message);

        if (response.ok) {
            loadDashboard();
            loadItems();
        }

    } catch (error) {
        alert("Could not delete report.");
    }
}


// INITIAL PAGE LOAD
loadItems();

if (token) {
    loadDashboard();
    document.getElementById("logoutBtn").hidden = false;
}