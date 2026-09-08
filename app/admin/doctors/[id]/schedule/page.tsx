"use client";

import { useNotification } from "@/lib/notification-context";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { ChevronLeft, Save } from "lucide-react";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Separator } from "@/components/ui/separator";
import { isFreeConsultationServiceName } from "@/lib/free-consultation-service";

const daysOfWeek = [
  { name: "Monday", value: 1 },
  { name: "Tuesday", value: 2 },
  { name: "Wednesday", value: 3 },
  { name: "Thursday", value: 4 },
  { name: "Friday", value: 5 },
  { name: "Saturday", value: 6 },
  { name: "Sunday", value: 7 },
];

interface Shift {
  startTime: string;
  endTime: string;
  breakTime: string;
}

interface DaySchedule {
  enabled: boolean;
  shifts: Shift[];
}

export default function DoctorSchedulePage() {
  const params = useParams();
  const doctorId = params.id as string;
  const { success: notifySuccess, error: notifyError } = useNotification();
  
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [doctorName, setDoctorName] = useState("Doctor");
  const [isFreeConsultDoctor, setIsFreeConsultDoctor] = useState(false);

  // State for each day's schedule
  const defaultShift: Shift = { startTime: "09:00", endTime: "17:00", breakTime: "13:00" };
  const [schedules, setSchedules] = useState<Record<string, DaySchedule>>({
    Monday: { enabled: true, shifts: [{ ...defaultShift }] },
    Tuesday: { enabled: true, shifts: [{ ...defaultShift }] },
    Wednesday: { enabled: true, shifts: [{ ...defaultShift }] },
    Thursday: { enabled: true, shifts: [{ ...defaultShift }] },
    Friday: { enabled: true, shifts: [{ ...defaultShift }] },
    Saturday: { enabled: false, shifts: [{ ...defaultShift }] },
    Sunday: { enabled: false, shifts: [{ ...defaultShift }] },
  });

  // Load existing timings
  useEffect(() => {
    if (doctorId) {
      fetchTimings();
      fetchDoctorMeta();
    }
  }, [doctorId]);

  const fetchDoctorMeta = async () => {
    try {
      const response = await fetch("/api/doctor/getall");
      const result = await response.json();
      if (!response.ok || !result?.success || !Array.isArray(result?.data)) {
        return;
      }
      const doctor = result.data.find((item: any) => String(item.id) === String(doctorId));
      if (!doctor) {
        return;
      }
      setDoctorName(doctor.doctor_name || "Doctor");
      setIsFreeConsultDoctor(
        Array.isArray(doctor.services) &&
          doctor.services.some((s: any) =>
            isFreeConsultationServiceName(s.service_name || "")
          )
      );
    } catch (error) {
      console.error("Error fetching doctor meta:", error);
    }
  };

  const fetchTimings = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/doctor/gettimings?doctor_id=${doctorId}`);
      const result = await response.json();
      
      if (result.success && result.data.length > 0) {
        const newSchedules: Record<string, DaySchedule> = {
          Monday: { enabled: false, shifts: [] },
          Tuesday: { enabled: false, shifts: [] },
          Wednesday: { enabled: false, shifts: [] },
          Thursday: { enabled: false, shifts: [] },
          Friday: { enabled: false, shifts: [] },
          Saturday: { enabled: false, shifts: [] },
          Sunday: { enabled: false, shifts: [] },
        };
        result.data.forEach((timing: any) => {
          const dayName = daysOfWeek.find(d => d.value === timing.day_of_week)?.name;
          if (dayName) {
            if (!newSchedules[dayName].enabled) {
              newSchedules[dayName] = { enabled: true, shifts: [] };
            }
            newSchedules[dayName].enabled = true;
            newSchedules[dayName].shifts.push({
              startTime: timing.start_time.substring(0, 5),
              endTime: timing.end_time.substring(0, 5),
              breakTime: timing.break_time ? timing.break_time.substring(0, 5) : "13:00",
            });
          }
        });
        daysOfWeek.forEach((day) => {
          if (newSchedules[day.name].shifts.length === 0) {
            newSchedules[day.name].shifts = [{ ...defaultShift }];
          }
        });
        setSchedules(newSchedules);
      }
    } catch (error) {
      console.error('Error fetching timings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleDay = (day: string) => {
    setSchedules((prev) => ({
      ...prev,
      [day]: { ...prev[day], enabled: !prev[day].enabled },
    }));
  };

  const updateShift = (day: string, shiftIndex: number, field: keyof Shift, value: string) => {
    setSchedules((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        shifts: prev[day].shifts.map((shift, index) =>
          index === shiftIndex ? { ...shift, [field]: value } : shift
        ),
      },
    }));
  };

  const addShift = (day: string) => {
    setSchedules((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        shifts: [...prev[day].shifts, { ...defaultShift }],
      },
    }));
  };

  const removeShift = (day: string, shiftIndex: number) => {
    setSchedules((prev) => {
      const nextShifts = prev[day].shifts.filter((_, index) => index !== shiftIndex);
      return {
        ...prev,
        [day]: {
          ...prev[day],
          shifts: nextShifts.length > 0 ? nextShifts : [{ ...defaultShift }],
        },
      };
    });
  };

  const handleSaveSchedule = async () => {
    setIsSaving(true);
    try {
      // Prepare timings data
      const timings = daysOfWeek
        .filter(day => schedules[day.name].enabled)
        .flatMap(day =>
          schedules[day.name].shifts.map((shift) => ({
            day_of_week: day.value,
            start_time: shift.startTime + ":00",
            end_time: shift.endTime + ":00",
            break_time: shift.breakTime ? shift.breakTime + ":00" : null,
            slot_duration: 30,
          }))
        );

      const response = await fetch('/api/doctor/addorupdatedoctortiming', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          doctor_id: parseInt(doctorId),
          timings,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.details || result.error || 'Failed to save schedule');
      }

      notifySuccess('Schedule saved successfully!');
    } catch (err: any) {
      console.error('Error saving schedule:', err);
      notifyError(`Error: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            asChild
            className="rounded-full shadow-sm shrink-0"
          >
            <Link href="/admin/doctors">
              <ChevronLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-text-primary">
              Manage Schedule
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Set working hours and exceptions for {doctorName}.
            </p>
            {isFreeConsultDoctor && (
              <p className="text-teal-700 mt-1 text-sm font-medium">
                This doctor is mapped to Free Consultation. These timings will be used for free-consultation booking slots.
              </p>
            )}
          </div>
        </div>
        <Button className="shadow-sm gap-2" onClick={handleSaveSchedule} disabled={isSaving}>
          <Save className="h-4 w-4" /> {isSaving ? 'Saving...' : 'Save Schedule'}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 xl:grid-cols-4 mt-2">
        {/* Working Hours Settings */}
        <div className="lg:col-span-2 xl:col-span-3 space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-4 border-b">
              <CardTitle className="text-lg flex justify-between items-center">
                Weekly Routine
              </CardTitle>
              <CardDescription>
                Configure standard working hours and break times per day.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading schedule...
                </div>
              ) : (
                <div className="space-y-6">
                  {daysOfWeek.map((day) => (
                    <div
                      key={day.name}
                      className="rounded-lg border bg-background p-4 mb-4"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`day-${day.name}`}
                            checked={schedules[day.name].enabled}
                            onCheckedChange={() => toggleDay(day.name)}
                          />
                          <Label
                            htmlFor={`day-${day.name}`}
                            className={`text-base font-semibold ${schedules[day.name].enabled ? "text-text-primary" : "text-text-muted"}`}
                          >
                            {day.name}
                          </Label>
                        </div>

                        {schedules[day.name].enabled && (
                          <Button
                            type="button"
                            variant="default"
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={() => addShift(day.name)}
                          >
                            Add Shift
                          </Button>
                        )}
                      </div>

                      {schedules[day.name].enabled ? (
                        <div className="space-y-3">
                          <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-1 text-xs font-medium text-muted-foreground">
                            <div className="sm:col-span-4">Start Time</div>
                            <div className="sm:col-span-4">End Time</div>
                            <div className="sm:col-span-3">Break Time</div>
                            <div className="sm:col-span-1 text-right">Action</div>
                          </div>

                          {schedules[day.name].shifts.map((shift, shiftIndex) => (
                            <div key={`${day.name}-${shiftIndex}`} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end rounded-md border bg-muted/20 p-2">
                              <div className="sm:col-span-4">
                                <Label className="sm:hidden text-xs mb-1 block text-text-muted">
                                  Start Time
                                </Label>
                                <Input
                                  type="time"
                                  value={shift.startTime}
                                  onChange={(e) => updateShift(day.name, shiftIndex, 'startTime', e.target.value)}
                                  className="w-full h-9"
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <Label className="sm:hidden text-xs mb-1 block text-text-muted">
                                  End Time
                                </Label>
                                <Input
                                  type="time"
                                  value={shift.endTime}
                                  onChange={(e) => updateShift(day.name, shiftIndex, 'endTime', e.target.value)}
                                  className="w-full h-9"
                                />
                              </div>
                              <div className="sm:col-span-3">
                                <Label className="sm:hidden text-xs mb-1 block text-text-muted">
                                  Break Time
                                </Label>
                                <Input
                                  type="time"
                                  value={shift.breakTime}
                                  onChange={(e) => updateShift(day.name, shiftIndex, 'breakTime', e.target.value)}
                                  className="w-full h-9"
                                />
                              </div>
                              <div className="sm:col-span-1 flex justify-end">
                                {schedules[day.name].shifts.length > 1 && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-9 px-2 text-xs"
                                    onClick={() => removeShift(day.name, shiftIndex)}
                                  >
                                    Remove
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-text-muted italic">
                          Not Working
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Calendar Exceptions */}
        <div className="space-y-6">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Specific Exceptions</CardTitle>
              <CardDescription>
                Select a date to set a specific schedule or mark as off.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center flex-col items-center">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                className="rounded-md border p-3 flex "
              />

              {date && (
                <div className="w-full mt-6 space-y-4">
                  <Separator />
                  <div className="pt-2">
                    <h4 className="font-medium text-sm text-text-primary mb-3 block">
                      Exception for {date.toLocaleDateString()}
                    </h4>

                    <div className="flex items-center space-x-2 mb-4">
                      <Checkbox id="is-off" />
                      <Label htmlFor="is-off">Mark as Day Off</Label>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Custom Start</Label>
                        <Input type="time" className="h-8 text-sm" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Custom End</Label>
                        <Input type="time" className="h-8 text-sm" />
                      </div>
                      <Button
                        size="sm"
                        className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white"
                        variant="default"
                      >
                        Add Exception
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
