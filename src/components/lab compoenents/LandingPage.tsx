
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserRole } from "@/types/user";
import { Microscope, Stethoscope, Users, FlaskConical } from "lucide-react";

interface LandingPageProps {
  onRoleSelect: (role: UserRole) => void;
}

const LandingPage = ({ onRoleSelect }: LandingPageProps) => {
  const roles = [
    {
      id: "lab-technician" as UserRole,
      title: "Lab Technician",
      description: "Manage samples, conduct tests, and input results",
      icon: Microscope,
      color: "bg-sky-600",
    },
    {
      id: "doctor" as UserRole,
      title: "Doctor",
      description: "View patient results, request tests, and analyze reports",
      icon: Stethoscope,
      color: "bg-slate-700",
    },
    {
      id: "patient" as UserRole,
      title: "Patient",
      description: "View test results, track status, and download reports",
      icon: Users,
      color: "bg-sky-600",
    },
    {
      id: "researcher" as UserRole,
      title: "Researcher",
      description: "Access anonymized data and conduct research studies",
      icon: FlaskConical,
      color: "bg-slate-700",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-6xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
 Hospital Lab Management System
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Comprehensive laboratory management solution for healthcare professionals,
            patients, and researchers. Choose your role to get started.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {roles.map((role) => {
            const IconComponent = role.icon;
            return (
              <Card
                key={role.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm transition-colors cursor-pointer"
                onClick={() => onRoleSelect(role.id)}
              >
                <CardHeader className="text-center">
                  <div className={`w-12 h-12 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 border border-sky-100 dark:border-sky-900 flex items-center justify-center mx-auto mb-4`}>
                    <IconComponent className="w-8 h-8 text-sky-600 dark:text-sky-400" />
                  </div>
                  <CardTitle className="text-xl">{role.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-center">
                    {role.description}
                  </CardDescription>
                  <Button className="w-full mt-4" variant="outline">
                    Enter Portal
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <p className="text-sm text-gray-500">
            Secure • HIPAA Compliant • Real-time Sync
          </p>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
