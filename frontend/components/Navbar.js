"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function Navbar() {
    const { user, logout } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        await logout();
        router.push("/login");
    };

    return (
        <motion.nav
            className="navbar"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
        >
            <div className="navbar-inner">
                <div className="navbar-brand" onClick={() => router.push("/")}>
                    <span className="brand-icon">⚡</span>
                    <span className="brand-text">ElectriForecast</span>
                </div>
                {user && (
                    <div className="navbar-right">
                        <span className="user-email">{user.email}</span>
                        <button className="btn-logout" onClick={handleLogout}>
                            Sign Out
                        </button>
                    </div>
                )}
            </div>
        </motion.nav>
    );
}
