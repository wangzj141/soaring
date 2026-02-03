async function testCreateUser() {
    const user = {
        name: "Test User",
        username: "testuser" + Math.floor(Math.random() * 1000),
        password: "password123",
        role: "开发工程师"
    };

    try {
        // First login as admin to get token
        const loginRes = await fetch("http://localhost:3001/api/auth/login", {
            method: "POST",
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: "admin", password: "admin123" })
        });
        const loginData = await loginRes.json();

        if (!loginData.success) {
            console.error("Login failed:", loginData);
            return;
        }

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

testCreateUser();
