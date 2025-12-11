const express = require("express");
const session = require("express-session");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;


app.use(express.urlencoded({ extended: true })); 

app.use(
  session({
    secret: "super-secret-ctf-key", 
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true
    }
  })
);


const users = [
  {
    username: "alice",
    password: "cats123",
    role: "user"
  },
  {
    username: "bob",
    password: "password1", 
    role: "user"
  },
  {
    username: "admin",
    password: "winter2025!",
    role: "admin"
  }
];


function findUserByUsername(username) {
  return users.find((u) => u.username === username);
}

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.status(403).send(`
      <h1>Forbidden</h1>
      <p>You must be an admin to view this page.</p>
      <p><a href="/">Back to home</a></p>
    `);
  }
  next();
}



app.get("/", (req, res) => {
  const loggedInUser = req.session.user;

  res.send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Auth Failure CTF</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; background: #111; color: #eee; }
          .card { max-width: 600px; padding: 20px; background: #1d1d1d; border-radius: 8px; box-shadow: 0 0 10px rgba(0,0,0,0.6); }
          a { color: #4db6ff; text-decoration: none; }
          a:hover { text-decoration: underline; }
          code { background: #222; padding: 2px 4px; border-radius: 4px; }
          .hint { margin-top: 20px; font-size: 0.9rem; color: #aaa; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>Authentication Failure CTF</h1>
          <p>
            You have been hired to test the login system of <strong>Acme Corp</strong>.
            The developers are <em>absolutely sure</em> their authentication is secure.
          </p>
          <p>
            Your goal: Log in as the <strong>admin</strong> user and retrieve the hidden flag.
          </p>

          <p>
            <a href="/login">🔐 Go to Login</a>
            ${loggedInUser ? ` | Logged in as <strong>${loggedInUser.username}</strong> (<a href="/logout">logout</a>)` : ""}
          </p>

          <p>
            There might be <strong>other users</strong> like <code>alice</code> or <code>bob</code>, but they don’t have access to the flag.
          </p>

          <div class="hint">
            <!-- Intentional "hinty" dev note -->
            <!-- TODO: Clean up login logic before production. The admin role check is a bit messy, but it's fine for now. -->
          </div>
        </div>
      </body>
    </html>
  `);
});


app.get("/login", (req, res) => {
  const error = req.query.error;
  res.send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Login - Auth Failure CTF</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; background: #111; color: #eee; }
          .card { max-width: 400px; padding: 20px; background: #1d1d1d; border-radius: 8px; box-shadow: 0 0 10px rgba(0,0,0,0.6); }
          label { display: block; margin: 10px 0 4px; }
          input[type="text"], input[type="password"] {
            width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #333;
            background: #111; color: #eee;
          }
          button {
            margin-top: 15px; padding: 8px 16px; border: none; border-radius: 4px;
            background: #4db6ff; color: #111; font-weight: bold; cursor: pointer;
          }
          button:hover { opacity: 0.9; }
          .error { color: #ff6b6b; margin-top: 10px; }
          a { color: #4db6ff; text-decoration: none; }
          a:hover { text-decoration: underline; }
          .hint { margin-top: 20px; font-size: 0.85rem; color: #aaa; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>Login</h1>
          <form method="POST" action="/login">
            <label for="username">Username</label>
            <input id="username" name="username" type="text" autocomplete="off" required />

            <label for="password">Password</label>
            <input id="password" name="password" type="password" autocomplete="off" required />

            <button type="submit">Sign In</button>
          </form>

          ${error ? `<p class="error">${error}</p>` : ""}

          <p style="margin-top:15px;">
            <a href="/">← Back to Home</a>
          </p>

          <div class="hint">
            <!-- Dev hint (intentional): 
                 The admin account is special. As long as we recognize them as "admin", 
                 the password check isn't critical... It's fine, right?
            -->
          </div>
        </div>
      </body>
    </html>
  `);
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = findUserByUsername(username);

  // The intention was:
  //   if (user && password === user.password && user.role === "admin") { ... }
  //   or
  //   if (user && password === user.password) { ... }
  //
  // But the developer wrote this condition instead:
  //
  //   if (user && (password === user.password || user.role === "admin")) { ... }
  //
  //   - For normal users, password must match.
  //   - For the admin user, role === "admin" makes the whole condition true,
  //     even if the password is WRONG.

  if (user && (password === user.password || user.role === "admin")) {
    req.session.user = {
      username: user.username,
      role: user.role
    };
    return res.redirect("/dashboard");
  }

  return res.redirect("/login?error=" + encodeURIComponent("Invalid username or password"));
});

app.get("/dashboard", requireLogin, (req, res) => {
  const user = req.session.user;
  res.send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Dashboard - Auth Failure CTF</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; background: #111; color: #eee; }
          .card { max-width: 600px; padding: 20px; background: #1d1d1d; border-radius: 8px; box-shadow: 0 0 10px rgba(0,0,0,0.6); }
          a { color: #4db6ff; text-decoration: none; }
          a:hover { text-decoration: underline; }
          code { background: #222; padding: 2px 4px; border-radius: 4px; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>Dashboard</h1>
          <p>Welcome, <strong>${user.username}</strong> (role: <code>${user.role}</code>).</p>

          <p>
            ${
              user.role === "admin"
                ? `You appear to be an <strong>admin</strong>. You might want to check the <a href="/admin">Admin Panel</a>…`
                : `You are a regular user. You probably don't have access to the <a href="/admin">Admin Panel</a>.`
            }
          </p>

          <p>
            <a href="/">← Back to Home</a> | <a href="/logout">Logout</a>
          </p>
        </div>
      </body>
    </html>
  `);
});

app.get("/admin", requireAdmin, (req, res) => {
  res.send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Admin Panel - Auth Failure CTF</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; background: #111; color: #eee; }
          .card { max-width: 600px; padding: 20px; background: #1d1d1d; border-radius: 8px; box-shadow: 0 0 10px rgba(0,0,0,0.6); }
          code { background: #222; padding: 2px 4px; border-radius: 4px; }
          a { color: #4db6ff; text-decoration: none; }
          a:hover { text-decoration: underline; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>Admin Panel</h1>
          <p>Welcome, administrator.</p>

          <p>
            Here is your flag:
          </p>

          <pre><code>FLAG{broken_login_logic_is_an_auth_failure}</code></pre>

          <h2>What went wrong?</h2>
          <p>
            This application trusted the user's <strong>role</strong> too much in the login check.
            The condition allowed any user with role <code>admin</code> to bypass a correct password.
          </p>

          <p>
            Correct logic should never allow a user to be treated as authenticated unless their password (or other auth factor)
            has been properly verified.
          </p>

          <p>
            <a href="/dashboard">← Back to Dashboard</a>
          </p>
        </div>
      </body>
    </html>
  `);
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

app.listen(PORT, () => {
  console.log(`Auth Failure CTF app listening on http://localhost:${PORT}`);
});