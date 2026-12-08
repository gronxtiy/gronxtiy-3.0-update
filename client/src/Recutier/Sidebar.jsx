
import React, { useState } from "react";
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  Inbox,
  Video,
  Star,
  Calendar,
  BarChart3,
  Settings,
  MessageCircle,
  BriefcaseBusiness,

} from "lucide-react";



import "./Sidebar.css";

import RecutierDashboard from "./RecutierDashboard";
import MyJobs from "./MyJobs";
import VideoProfiles from "./VideoProfiles";
import Interviews from "./Interviews";
import Analytics from "./Analytics";
import SettingsPage from "./Settings";
import PostJob from "./PostJob";
import RecruiterApplications from "./RecruiterApplications";
import ShortlistedCandidates from "./ShortlistedCandidates";
import Messages from "./Messages";
import WalkIn from "./WalkIn";

export default function Sidebar() {
  const [active, setActive] = useState("Dashboard");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [pendingCall, setPendingCall] = useState(null);

  // Open the selected student's chat from Interviews.jsx.
  const openStudentMessage = (studentId, callType = null) => {
    if (!studentId) {
      alert("Student ID not found.");
      return;
    }

    setSelectedStudentId(String(studentId));
    setPendingCall(
      callType
        ? {
            studentId: String(studentId),
            callType,
            requestId: Date.now(),
          }
        : null
    );
    setActive("Messages");
  };

  const menuItems = [
    { name: "Dashboard", icon: <LayoutDashboard size={20} /> },
    { name: "Post Job", icon: <PlusCircle size={20} /> },

    // Walk-in section
    { name: "Walk-in", icon: <BriefcaseBusiness size={20} /> },


    { name: "My Jobs", icon: <FileText size={20} /> },
    { name: "Applications", icon: <Inbox size={20} /> },
    { name: "Videos", icon: <Video size={20} /> },
    { name: "Shortlisted", icon: <Star size={20} /> },
    { name: "Interviews", icon: <Calendar size={20} /> },
    { name: "Messages", icon: <MessageCircle size={20} /> },
    { name: "Analytics", icon: <BarChart3 size={20} /> },
    { name: "Settings", icon: <Settings size={20} /> },
  ];

  const renderPage = () => {
    switch (active) {
      case "Dashboard":
        return <RecutierDashboard />;

      case "Post Job":
        return <PostJob />;

        case "Walk-in":
        return <WalkIn />;

      case "My Jobs":
        return <MyJobs />;

      case "Applications":
        return <RecruiterApplications />;

      case "Videos":
        return <VideoProfiles />;

      case "Shortlisted":
        return (
          <ShortlistedCandidates
            onBackToApplications={() => setActive("Applications")}
          />
        );

      case "Interviews":
        return (
          <Interviews
            onOpenMessage={openStudentMessage}
          />
        );

      case "Messages":
        return (
          <Messages
            key={selectedStudentId || "all-conversations"}
            initialStudentId={selectedStudentId}
            pendingCall={pendingCall}
          />
        );

      case "Analytics":
        return <Analytics />;

      case "Settings":
        return <SettingsPage />;

      default:
        return <RecutierDashboard />;
    }
  };

  return (
    <div className="dashboard-container">
      <div className="sidebar">

        {menuItems.map((item) => (
          <SidebarItem
            key={item.name}
            icon={item.icon}
            text={item.name}
            active={active === item.name}
            onClick={() => {
              setActive(item.name);

              // Opening Messages manually shows all conversations.
              if (item.name === "Messages") {
                setSelectedStudentId("");
                setPendingCall(null);
              }
            }}
          />
        ))}
      </div>

      <div className="content">{renderPage()}</div>
    </div>
  );
}

function SidebarItem({ icon, text, active, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`sidebar-item ${active ? "active" : ""}`}
    >
      {icon}
      <span>{text}</span>
    </div>
  );
}
