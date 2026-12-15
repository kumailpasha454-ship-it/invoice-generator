const API_URL = "http://localhost:3000/api/invoices";

const editor = document.getElementById("editor");
const newInvoiceBtn = document.getElementById("newInvoiceBtn");
const addItemBtn = document.getElementById("addItemBtn");
const itemsContainer = document.getElementById("itemsContainer");

const companyName = document.getElementById("companyname");
const companyEmail = document.getElementById("companyemail");
const companyAddress = document.getElementById("companyaddress");

const customerName = document.getElementById("customername");
const customerEmail = document.getElementById("customeremail");
const customerAddress = document.getElementById("customeraddress");

const invoiceNumber = document.getElementById("invoiceNumber");
const invoiceDate = document.getElementById("invoiceDate");

const discountInput = document.getElementById("discount");
const taxInput = document.getElementById("tax");
const currencyInput = document.getElementById("currency");

const subtotalElement = document.getElementById("subtotal");
const discountAmountElement = document.getElementById("discountAmount");
const taxAmountElement = document.getElementById("taxAmount");
const grandTotalElement = document.getElementById("grandTotal");

const notesInput = document.getElementById("notes");

const resetBtn = document.getElementById("resetBtn");
const printBtn = document.getElementById("printBtn");
const searchInput = document.getElementById("searchInput");
const invoiceHistory = document.getElementById("invoiceHistory");

let invoices = [];
let editingInvoiceId = null;

function generateInvoiceNumber() {
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    return "INV-" + Date.now().toString().slice(-6) + "-" + randomNumber;
}

function setCurrentDate() {
    const today = new Date();
    invoiceDate.value =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");
}

function addItem(name = "", quantity = 1, price = 0) {
    const itemRow = document.createElement("div");
    itemRow.className = "invoice-item";

    itemRow.innerHTML = `
        <input
            type="text"
            class="item-name"
            placeholder="Product / Service"
            value="${escapeHTML(name)}"
            required
        >
        <input
            type="number"
            class="item-qty"
            placeholder="Quantity"
            min="1"
            value="${quantity}"
            required
        >
        <input
            type="number"
            class="item-price"
            placeholder="Price"
            min="0"
            step="0.01"
            value="${price}"
            required
        >
        <strong class="item-total">0.00</strong>
        <button type="button" class="remove-item">
            Remove
        </button>
    `;

    itemsContainer.appendChild(itemRow);
    calculateTotal();
}

itemsContainer.addEventListener("click", function(event) {
    if (event.target.classList.contains("remove-item")) {
        event.target.closest(".invoice-item").remove();
        calculateTotal();
    }
});

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(character) {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };
        return characters[character];
    });
}

function formatMoney(amount) {
    const currency = currencyInput.value || "USD";
    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currency
        }).format(amount);
    } catch (error) {
        return currency + " " + Number(amount).toFixed(2);
    }
}

function calculateTotal() {
    const itemRows = itemsContainer.querySelectorAll(".invoice-item");
    let subtotal = 0;

    itemRows.forEach(function(row) {
        const quantity = Number(row.querySelector(".item-qty").value) || 0;
        const price = Number(row.querySelector(".item-price").value) || 0;
        const itemTotal = quantity * price;

        row.querySelector(".item-total").textContent = formatMoney(itemTotal);
        subtotal += itemTotal;
    });

    let discountPercent = Number(discountInput.value) || 0;
    discountPercent = Math.min(100, Math.max(0, discountPercent));
    const discountAmount = subtotal * discountPercent / 100;

    let taxPercent = Number(taxInput.value) || 0;
    taxPercent = Math.min(100, Math.max(0, taxPercent));
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = afterDiscount * taxPercent / 100;

    const grandTotal = afterDiscount + taxAmount;

    subtotalElement.textContent = formatMoney(subtotal);
    discountAmountElement.textContent = formatMoney(discountAmount);
    taxAmountElement.textContent = formatMoney(taxAmount);
    grandTotalElement.textContent = formatMoney(grandTotal);
}

function getItems() {
    const rows = itemsContainer.querySelectorAll(".invoice-item");
    const items = [];

    rows.forEach(function(row) {
        items.push({
            name: row.querySelector(".item-name").value.trim(),
            quantity: Number(row.querySelector(".item-qty").value) || 0,
            price: Number(row.querySelector(".item-price").value) || 0
        });
    });

    return items;
}

// Backend se saare invoices lana
async function loadInvoices() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error("Invoices load nahi ho sakay");
        }
        invoices = await response.json();
        renderHistory(searchInput.value);
    } catch (error) {
        console.error(error);
        invoiceHistory.innerHTML = `<p class="history-empty">Backend server se connect nahi ho saka. Check karein ke server chal raha hai.</p>`;
    }
}

// Naya ya edited invoice backend mein save karna
async function saveInvoice(event) {
    event.preventDefault();

    const items = getItems();

    if (!customerName.value.trim()) {
        alert("Please enter customer name.");
        customerName.focus();
        return;
    }

    if (items.length === 0) {
        alert("Please add at least one invoice item.");
        return;
    }

    for (const item of items) {
        if (!item.name || item.quantity <= 0 || item.price < 0) {
            alert("Please check all invoice items.");
            return;
        }
    }

    const subtotal = items.reduce(function(total, item) {
        return total + item.quantity * item.price;
    }, 0);

    const discountPercent = Number(discountInput.value) || 0;
    const discountAmount = subtotal * discountPercent / 100;
    const afterDiscount = subtotal - discountAmount;

    const taxPercent = Number(taxInput.value) || 0;
    const taxAmount = afterDiscount * taxPercent / 100;
    const grandTotal = afterDiscount + taxAmount;

    const invoice = {
        id: editingInvoiceId || Date.now().toString(),
        company: {
            name: companyName.value,
            email: companyEmail.value,
            address: companyAddress.value
        },
        customer: {
            name: customerName.value,
            email: customerEmail.value,
            address: customerAddress.value
        },
        number: invoiceNumber.value,
        date: invoiceDate.value,
        items: items,
        discount: discountPercent,
        tax: taxPercent,
        currency: currencyInput.value,
        subtotal: subtotal,
        discountAmount: discountAmount,
        taxAmount: taxAmount,
        grandTotal: grandTotal,
        notes: notesInput.value
    };

    try {
        let response;

        if (editingInvoiceId) {
            response = await fetch(`${API_URL}/${editingInvoiceId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(invoice)
            });
        } else {
            response = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(invoice)
            });
        }

        if (!response.ok) {
            throw new Error("Invoice save nahi ho saka");
        }

        alert("Invoice saved successfully!");
        await loadInvoices();
        resetForm();
    } catch (error) {
        console.error(error);
        alert("Error: Invoice backend mein save nahi ho saka.");
    }
}

function resetForm() {
    editor.reset();
    itemsContainer.innerHTML = "";
    editingInvoiceId = null;
    invoiceNumber.value = generateInvoiceNumber();
    setCurrentDate();
    addItem();
    calculateTotal();
}

function editInvoice(id) {
    const invoice = invoices.find(function(item) {
        return item.id === id;
    });

    if (!invoice) return;

    editingInvoiceId = id;

    companyName.value = invoice.company.name;
    companyEmail.value = invoice.company.email;
    companyAddress.value = invoice.company.address;

    customerName.value = invoice.customer.name;
    customerEmail.value = invoice.customer.email;
    customerAddress.value = invoice.customer.address;

    invoiceNumber.value = invoice.number;
    invoiceDate.value = invoice.date;

    discountInput.value = invoice.discount;
    taxInput.value = invoice.tax;
    currencyInput.value = invoice.currency;
    notesInput.value = invoice.notes;

    itemsContainer.innerHTML = "";
    invoice.items.forEach(function(item) {
        addItem(item.name, item.quantity, item.price);
    });

    calculateTotal();
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Invoice backend se delete karna
async function deleteInvoice(id) {
    const confirmDelete = confirm("Are you sure you want to delete this invoice?");
    if (!confirmDelete) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Invoice delete nahi ho saka");
        }

        await loadInvoices();
    } catch (error) {
        console.error(error);
        alert("Error: Invoice delete nahi ho saka.");
    }
}

function renderHistory(searchText = "") {
    invoiceHistory.innerHTML = "";

    const filteredInvoices = invoices.filter(function(invoice) {
        const searchData =
            invoice.number + " " +
            invoice.customer.name + " " +
            invoice.customer.email;

        return searchData.toLowerCase().includes(searchText.toLowerCase());
    });

    if (filteredInvoices.length === 0) {
        const emptyState = document.createElement("p");
        emptyState.className = "history-empty";
        emptyState.textContent = invoices.length === 0
            ? "Your saved invoices will appear here."
            : "No invoices match your search.";
        invoiceHistory.appendChild(emptyState);
        return;
    }

    filteredInvoices.forEach(function(invoice) {
        const card = document.createElement("div");
        card.className = "invoice-card";

        const amount = new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: invoice.currency
        }).format(invoice.grandTotal);

        card.innerHTML = `
            <h3>${escapeHTML(invoice.number)}</h3>
            <p>Customer: ${escapeHTML(invoice.customer.name)}</p>
            <p>Date: ${escapeHTML(invoice.date)}</p>
            <h4>${amount}</h4>
            <button type="button" class="edit-invoice">Edit</button>
            <button type="button" class="delete-invoice">Delete</button>
        `;

        card.querySelector(".edit-invoice").addEventListener("click", function() {
            editInvoice(invoice.id);
        });

        card.querySelector(".delete-invoice").addEventListener("click", function() {
            deleteInvoice(invoice.id);
        });

        invoiceHistory.appendChild(card);
    });
}

addItemBtn.addEventListener("click", function() {
    addItem();
});

itemsContainer.addEventListener("input", calculateTotal);
discountInput.addEventListener("input", calculateTotal);
taxInput.addEventListener("input", calculateTotal);
currencyInput.addEventListener("change", calculateTotal);

editor.addEventListener("submit", saveInvoice);

resetBtn.addEventListener("click", function() {
    resetForm();
});

newInvoiceBtn.addEventListener("click", function() {
    resetForm();
});

printBtn.addEventListener("click", function() {
    window.print();
});

searchInput.addEventListener("input", function() {
    renderHistory(searchInput.value);
});

// Page load setup
invoiceNumber.value = generateInvoiceNumber();
setCurrentDate();
addItem();
calculateTotal();
loadInvoices();