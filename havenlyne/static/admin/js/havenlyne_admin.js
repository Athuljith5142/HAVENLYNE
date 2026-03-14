document.addEventListener("DOMContentLoaded", function () {
    const salesElement = document.getElementById("dashboard-sales-chart");
    const monthlyElement = document.getElementById("dashboard-monthly-chart");

    if (!window.Chart || !salesElement || !monthlyElement) {
        return;
    }

    const salesData = JSON.parse(salesElement.textContent);
    const monthlyData = JSON.parse(monthlyElement.textContent);

    const sharedGridColor = "rgba(160, 132, 100, 0.15)";
    const labelColor = "#8a6b4d";

    const lineCtx = document.getElementById("dailySalesChart");
    if (lineCtx) {
        new Chart(lineCtx, {
            type: "line",
            data: {
                labels: salesData.labels,
                datasets: [
                    {
                        label: "Sales",
                        data: salesData.sales,
                        borderColor: "#c98d55",
                        backgroundColor: "rgba(201, 141, 85, 0.16)",
                        fill: true,
                        tension: 0.35,
                        borderWidth: 3,
                        yAxisID: "y",
                    },
                    {
                        label: "Orders",
                        data: salesData.orders,
                        borderColor: "#5f8d76",
                        backgroundColor: "rgba(95, 141, 118, 0.08)",
                        tension: 0.35,
                        borderWidth: 2,
                        yAxisID: "y1",
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: sharedGridColor },
                        ticks: { color: labelColor },
                    },
                    y1: {
                        beginAtZero: true,
                        position: "right",
                        grid: { display: false },
                        ticks: { color: labelColor },
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: labelColor },
                    },
                },
                plugins: {
                    legend: {
                        labels: { color: labelColor },
                    },
                },
            },
        });
    }

    const barCtx = document.getElementById("monthlySalesChart");
    if (barCtx) {
        new Chart(barCtx, {
            type: "bar",
            data: {
                labels: monthlyData.labels,
                datasets: [
                    {
                        label: "Revenue",
                        data: monthlyData.sales,
                        backgroundColor: [
                            "rgba(209, 164, 107, 0.85)",
                            "rgba(201, 141, 85, 0.85)",
                            "rgba(183, 127, 69, 0.85)",
                            "rgba(160, 107, 57, 0.85)",
                            "rgba(222, 177, 119, 0.85)",
                            "rgba(95, 141, 118, 0.85)",
                        ],
                        borderRadius: 12,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: sharedGridColor },
                        ticks: { color: labelColor },
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: labelColor },
                    },
                },
                plugins: {
                    legend: {
                        labels: { color: labelColor },
                    },
                },
            },
        });
    }
});
