import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    let token;
   //  checking token in present or not in authorization header 
    if (
      req.headers.authorization &&
      // we expecting the bearer token so give a space
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        message: "Not authoried, no token",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // if verify was done docoded payload gives the userid
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        message: "user no longer exists",
      });
    }
    // if user is found we attach them to the count
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      kkm:"protect middleware",
      message: "Not authorized, token invalid",
    });
  }
};
