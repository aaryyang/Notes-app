import ratelimit from "../config/upstash.js";

const rateLimiter = async (req,res,next)=>{
    try {
        const {success} = await ratelimit.limit("my-rate-limit");
        if(!success) return res.status(429).json({message:"Too many requests, please try again later"});

        next();
        } catch (error) {
        console.error("Rate limiter error, allowing request through:", error);
        next(); // fail open: allow request if rate limiter itself fails
    }
}

export default rateLimiter;
