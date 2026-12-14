const express = require("express");
const app = express();
const dotenv = require("dotenv");
const bodyParser = require("body-parser");
const router = require("./alto-app/routes");
const mysql = require("./alto-app/mysql");


// initialize dotenv
dotenv.config();

// set our port
const port = process.env.PORT || 5001;

// get all data/stuff of the body (POST) parameters
// parse application/jsonock

app.use(express.urlencoded({extended: true})); 
app.use(express.json());



// Browsers may only call this API from these sites (the newsletter form posts
// straight from the browser). Override with CORS_ORIGINS="https://a.com,https://b.com".
const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  "https://www.altobeats.com,https://altobeats.com,http://localhost:3000,http://localhost:3002,http://localhost:1931"
)
  .split(",")
  .map((o) => o.trim());

app.use(function (req, res, next) {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
  }
  res.header("Vary", "Origin");
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET,PUT,POST,DELETE");
  res.header("withCredentials", true);
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept,Cookie, x-access-token"
  );
  next();
});

// register routes
app.use(router);

mysql
  .connect(process.env.MYSQL_URL)
  .then(() => app.listen(port, "127.0.0.1"))
  .then(() =>
    console.log(`Node server is running and listening on port: ${port}`)
  )
  .catch((err) => {
    console.error("MySQL Error :: " + JSON.stringify(err.message));
    process.exit(1);
  });
