import { useState, useRef, useEffect } from "react";

const label = "text-sm font-bold";
const input =
  "mt-1 mb-3 w-full rounded-[14px] border-2 border-[#1E1B18] bg-white px-3.5 py-2.5";
const button =
  "w-full cursor-pointer rounded-full bg-[#1E1B18] px-6 py-3 font-bold text-[#FBF4E6]";

function AdminLogin() {
  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [admin, setAdmin] = useState(null);
  const usernameRef = useRef(null);

  useEffect(() => {
    usernameRef.current.focus();
  }, []);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    const username = form.username.trim();
    if (!username || !form.password) {
      setError("Enter your username and password.");
      usernameRef.current.focus();
      return;
    }
    // temp hardcoded credentials
    if (username === "laura" && form.password === "12345") {
      setError("");
      setAdmin({ fullName: "JB Admin" });
    } else {
      setError("Invalid username or password.");
    }
  }

  function handleLogout() {
    setAdmin(null);
    setForm({ username: "", password: "" });
  }

  if (admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6D55C]">
        <div className="w-[360px] max-w-[90%] rounded-[26px] bg-[#FBF4E6] p-6">
          <h1 className="mb-2 text-[42px] leading-none font-bold">
            Welcome, {admin.fullName}
          </h1>
          <p className="mb-5">You are logged in.</p>
          <button type="button" onClick={handleLogout} className={button}>
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6D55C]">
      <form
        onSubmit={handleSubmit}
        className="w-[360px] max-w-[90%] rounded-[26px] bg-[#FBF4E6] p-6"
      >
        <b className="text-[22px]">JB Photography</b>
        <h1 className="mt-3.5 mb-1.5 text-[42px] leading-none font-bold">
          Studio login
        </h1>
        <p className="mb-5">For studio staff only.</p>
        <label htmlFor="username" className={label}>
          Username
        </label>
        <input
          id="username"
          name="username"
          ref={usernameRef}
          value={form.username}
          onChange={handleChange}
          className={input}
        />
        <label htmlFor="password" className={label}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          className={input}
        />
        <button type="submit" className={button}>
          Log in
        </button>
        {error && <p className="mt-3 font-bold text-[#B3321B]">{error}</p>}
      </form>
    </div>
  );
}

export default AdminLogin;
