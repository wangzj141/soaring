async function testExistingUser() {
    const user = {
        name: "Admin User",
        username: "admin", // Already exists
        password: "password123",
        role: "开发工程师"
    };

    try {
        const loginRes = await fetch("http://localhost:3001/api/auth/login", {
            method: "POST",
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: "admin", password: "admin123" })
        });
        const loginData = await loginRes.json();
        const token = loginData.data.token;

        const res = await fetch("http://localhost:3001/api/users", {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(user)
        });
        const data = await res.json();
        console.log("Response:", JSON.stringify(data, null, 2));
    } catch (e) {
        console.error("Test failed:", e);
    }
}

testExistingUser();
