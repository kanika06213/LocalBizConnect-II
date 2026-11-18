import React from "react";
import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 text-sm mt-auto border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand info */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center space-x-2 text-white mb-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white font-bold text-base">
                ⚡
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                LocalBiz<span className="text-blue-400">Connect</span>
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your Hyperlocal Community Business Directory. Connecting customers with trusted neighborhood services, artisans, and stores.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white text-sm font-semibold mb-3">Marketplace</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/businesses" className="hover:text-white transition">Browse Businesses</Link></li>
              <li><Link to="/products" className="hover:text-white transition">Products & Services</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Register as Seller</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Account Login</Link></li>
            </ul>
          </div>

          {/* Core Categories */}
          <div>
            <h4 className="text-white text-sm font-semibold mb-3">Categories</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/businesses?category=Food" className="hover:text-white transition">Food & Dining</Link></li>
              <li><Link to="/businesses?category=Medicine" className="hover:text-white transition">Medicine & Health</Link></li>
              <li><Link to="/businesses?category=Carpenter" className="hover:text-white transition">Carpenter & Woodwork</Link></li>
              <li><Link to="/businesses?category=Plumber" className="hover:text-white transition">Plumber & Drainage</Link></li>
              <li><Link to="/businesses?category=Electrician" className="hover:text-white transition">Electrician & Wiring</Link></li>
              <li><Link to="/businesses?category=Grocery" className="hover:text-white transition">Grocery & Provisions</Link></li>
            </ul>
          </div>

          {/* Demo Credentials */}
          <div>
            <h4 className="text-white text-sm font-semibold mb-3">Demo Accounts</h4>
            <div className="text-xs space-y-1.5 bg-slate-800/60 p-3 rounded-lg border border-slate-700/60">
              <p><strong className="text-blue-400">Customer:</strong> customer@demo.com / customer123</p>
              <p><strong className="text-amber-400">Seller:</strong> seller@demo.com / seller123</p>
              <p><strong className="text-purple-400">Admin:</strong> admin@demo.com / admin123</p>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} LocalBizConnect-II. Built with React, Vite, Node.js, Express & MongoDB.</p>
          <p className="mt-2 sm:mt-0">Academic & Engineering Prototype - CE-2 / ST2 Verified</p>
        </div>
      </div>
    </footer>
  );
};
