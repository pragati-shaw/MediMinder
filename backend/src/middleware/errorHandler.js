// Every error in the app ends up here, so responses have the same shape
export function errorHandler(err, req, res, next) {
    if (err.name === "ZodError") {
        return res.status(400).json({
            message: err.issues[0]?.message || "Invalid input",
        });
    }

    // MongoDB error 11000 means a duplicate key, such as an email that already exists
    if (err.code === 11000) {
        return res.status(409).json({ message: "This email is already registered" });
    }

    if (!err.status) console.error(err);
    res.status(err.status || 500).json({
        message: err.status ? err.message : "Something went wrong on the server",
    });
}