const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const fs = require("fs");
const path = require("path");
const os = require("os");

let mongo, app, uploadDir, tokenA, tokenB, employeeAId, employeeBId;
const employee = (email, department="Engineering", position="Developer") => ({
  first_name: "Test", last_name: "Employee", email,
  position, department, salary: 78000, date_of_joining: "2026-03-10"
});
const auth = token => "Bearer " + token;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "comp3123-a2-"));
  process.env.MONGODB_URI = mongo.getUri("comp3123_assignment2");
  process.env.MONGODB_DB = "comp3123_assignment2";
  process.env.UPLOAD_DIR = uploadDir;
  process.env.JWT_SECRET = "test-secret-that-is-long-enough";
  process.env.JWT_EXPIRES_IN = "1h";
  process.env.NODE_ENV = "test";
  app = require("../src/app");
  for (const [u,email] of [["aaauser","aaa@example.com"],["bbbuser","bbb@example.com"]]) {
    const signup = await request(app).post("/api/v1/user/signup")
      .send({ username:u, email, password:"StrongPass123!" });
    expect(signup.status).toBe(201);
  }
  const loginA = await request(app).post("/api/v1/user/login")
    .send({ email:"aaa@example.com", password:"StrongPass123!" });
  const loginB = await request(app).post("/api/v1/user/login")
    .send({ email:"bbb@example.com", password:"StrongPass123!" });
  expect(loginA.status).toBe(200);
  expect(loginB.status).toBe(200);
  tokenA = loginA.body.token;
  tokenB = loginB.body.token;
});
afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
  if (uploadDir) fs.rmSync(uploadDir,{recursive:true,force:true});
});

test("owner-scoped search accepts both filters, case-insensitive partial match", async () => {
  const a = await request(app).post("/api/v1/emp/employees")
    .set("Authorization",auth(tokenA)).send(employee("a-search@example.com"));
  const b = await request(app).post("/api/v1/emp/employees")
    .set("Authorization",auth(tokenB)).send(employee("b-search@example.com"));
  expect(a.status).toBe(201);
  expect(b.status).toBe(201);
  employeeAId=a.body.employee._id;
  employeeBId=b.body.employee._id;
  const search = await request(app)
    .get("/api/v1/emp/employees/search?department=engineer&position=develop")
    .set("Authorization",auth(tokenA));
  expect(search.status).toBe(200);
  expect(search.body.count).toBe(1);
  expect(search.body.employees[0]._id).toBe(employeeAId);
  const none = await request(app)
    .get("/api/v1/emp/employees/search?department=Zoology")
    .set("Authorization",auth(tokenA));
  expect(none.status).toBe(200);
  expect(none.body.employees).toEqual([]);
});

test("literal regex metacharacters must not match unrelated fields", async () => {
  const response=await request(app).get("/api/v1/emp/employees/search?department=%2E%2A")
    .set("Authorization",auth(tokenA));
  expect(response.status).toBe(200);
  expect(response.body.count).toBe(0);
});

test("user A cannot view, update, delete or find user B employee", async () => {
  for (const method of ["get","put"]) {
    const req=request(app)[method]("/api/v1/emp/employees/"+employeeBId)
      .set("Authorization",auth(tokenA));
    if(method==="put")req.send(employee("changed@example.com"));
    const resp=await req;
    expect(resp.status).toBe(403);
  }
  const del=await request(app).delete("/api/v1/emp/employees?eid="+employeeBId)
    .set("Authorization",auth(tokenA));
  expect(del.status).toBe(403);
  const search=await request(app).get("/api/v1/emp/employees/search")
    .set("Authorization",auth(tokenA));
  expect(search.body.employees.every(e=>e._id!==employeeBId)).toBe(true);
});

test("multipart accepts real PNG and returns a served picture URL", async () => {
  const onePixelPng=Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlZjO4AAAAASUVORK5CYII=","base64");
  const response=await request(app).post("/api/v1/emp/employees")
    .set("Authorization",auth(tokenA))
    .field(employee("photo-test@example.com"))
    .attach("profile_picture",onePixelPng,{filename:"test.png",contentType:"image/png"});
  expect(response.status).toBe(201);
  expect(response.body.employee.profile_picture).toMatch(/^\/uploads\/[\w-]+\.png$/);
  const photo=await request(app).get(response.body.employee.profile_picture);
  expect(photo.status).toBe(200);
  expect(photo.headers["content-type"]).toMatch(/image\/png/);
  const deletion=await request(app).delete("/api/v1/emp/employees?eid="+response.body.employee._id)
    .set("Authorization",auth(tokenA));
  expect(deletion.status).toBe(204);
});

test("invalid type and oversized file are rejected with 400", async () => {
  const invalid=await request(app).post("/api/v1/emp/employees")
    .set("Authorization",auth(tokenA))
    .field(employee("invalid-pic@example.com"))
    .attach("profile_picture",Buffer.from("not an image"),{filename:"hack.txt",contentType:"text/plain"});
  expect(invalid.status).toBe(400);
  const tooLarge=await request(app).post("/api/v1/emp/employees")
    .set("Authorization",auth(tokenA))
    .field(employee("huge-pic@example.com"))
    .attach("profile_picture",Buffer.alloc(2*1024*1024+100,1),{filename:"huge.png",contentType:"image/png"});
  expect(tooLarge.status).toBe(400);
});
