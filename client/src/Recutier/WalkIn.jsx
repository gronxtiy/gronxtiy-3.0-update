
import React, { useState } from "react";
import {
  PlusCircle,
  BriefcaseBusiness,
  Users,
} from "lucide-react";

import "./WalkIn.css";

import PostWalkIn from "./PostWalkIn";
import MyWalkIns from "./MyWalkIns";
import WalkInApplications from "./WalkInApplications";

export default function WalkIn() {
  const [activeTab, setActiveTab] = useState("post");

  const tabs = [
    {
      id: "post",
      label: "Post Walk-in",
      icon: <PlusCircle size={19} />,
    },
    {
      id: "mywalkins",
      label: "My Walk-ins",
      icon: <BriefcaseBusiness size={19} />,
    },
    {
      id: "applications",
      label: "Applications",
      icon: <Users size={19} />,
    },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case "post":
        return <PostWalkIn />;

      case "mywalkins":
        return <MyWalkIns />;

      case "applications":
        return <WalkInApplications />;

      default:
        return <PostWalkIn />;
    }
  };

  return (
    <div className="walkin-page">

      <div className="walkin-header">
        <div>
          <h1>Walk-in Drives</h1>
          <p>
            Create and manage walk-in interviews and track student applications.
          </p>
        </div>
      </div>

      <div className="walkin-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`walkin-tab ${
              activeTab === tab.id ? "active" : ""
            }`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="walkin-content">
        {renderContent()}
      </div>

    </div>
  );
}
