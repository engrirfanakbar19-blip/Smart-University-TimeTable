
// Smart University Timetable System

console.log("JavaScript connected successfully!");


// Select HTML Elements

const currentDay = document.getElementById("current-day");

const currentTime = document.getElementById("current-time");

const classForm = document.getElementById("class-form");

// Select Student Registration Form
const studentForm = document.getElementById("student-form");

// Select Registered Students Display
const studentsList = document.getElementById("students-list");

// Select Student Filter Elements
const studentSectionFilter = document.getElementById(
    "student-section-filter"
);

const filterStudentsButton = document.getElementById(
    "filter-students-btn"
);

const clearStudentFilterButton = document.getElementById(
    "clear-student-filter-btn"
);

const classesToday = document.getElementById("classes-today");

const totalLectures = document.getElementById("total-lectures");



// Backend API URL
const API_URL = "http://localhost:5000/api/classes";

const nextClass = document.getElementById("next-class");

const searchClass = document.getElementById("search-class");

const filterDay = document.getElementById("filter-day");

const clearFilters = document.getElementById("clear-filters");
// Test selected elements

console.log(currentDay);
console.log(currentTime);
console.log(classForm);



// Get Current Day and Time

function updateDateTime() {

    const now = new Date();

    const days = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday"
    ];

    const today = days[now.getDay()];

    const time = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit"
    });

    currentDay.textContent = today;

    currentTime.textContent = time;

    // Highlight today's timetable column

document.querySelectorAll(".day-column").forEach(column => {
    column.classList.remove("today-column");
});

const todayColumn = document.getElementById(today.toLowerCase());

if (todayColumn) {
    todayColumn.classList.add("today-column");
}
}

// Run immediately
updateDateTime();

// Update every minute
setInterval(updateDateTime, 60000);



// Count Classes Scheduled Today

function updateClassesToday() {

    const today = new Date().getDay();

    const weekdays = {
        1: "monday",
        2: "tuesday",
        3: "wednesday",
        4: "thursday",
        5: "friday"
    };

    const dayId = weekdays[today];

    if (!dayId) {
        classesToday.textContent = 0;
        return;
    }

    const todayClasses = document.querySelectorAll(
        `#${dayId} .class-card`
    );

    classesToday.textContent = todayClasses.length;
}
// Update Total Lectures and Daily Counts
function updateTotalLectures() {

    const allLectures = document.querySelectorAll(
        ".day-column .class-card"
    );

    totalLectures.textContent = allLectures.length;

    const dayColumns = document.querySelectorAll(".day-column");

    dayColumns.forEach(column => {

        const count = column.querySelectorAll(".class-card").length;

        const dayCount = column.querySelector(".day-count");

        if (dayCount) {
            dayCount.textContent = count;
        }

    });

}



// Create a Lecture Card from Saved Data
function createSavedLectureCard(lecture) {

    const dayColumn = document.getElementById(lecture.day);

    if (!dayColumn) return;

    // Create lecture card
    const card = document.createElement("article");
    card.className = "class-card";

    // Store SQLite database ID on the lecture card
card.dataset.id = lecture.id;

    // Create lecture information
    const heading = document.createElement("h4");
    heading.textContent = lecture.subject;

    const teacherInfo = document.createElement("p");
    teacherInfo.textContent = "Teacher: " + lecture.teacher;

    // Display teacher email
const teacherEmailInfo = document.createElement("p");
teacherEmailInfo.textContent =
    "Teacher Email: " + (lecture.teacher_email || "Not provided");

// Display student section
const sectionInfo = document.createElement("p");
sectionInfo.textContent =
    "Section: " + (lecture.section || "Unassigned");

    const roomInfo = document.createElement("p");
    roomInfo.textContent = "Room: " + lecture.room;

    const timeInfo = document.createElement("p");
    timeInfo.textContent = "Time: " + lecture.time;

    // Create Edit Button
    const editButton = document.createElement("button");
    editButton.textContent = "Edit Class";
    editButton.className = "edit-class-btn";


// Edit lecture
editButton.addEventListener("click", async function() {

    const newSubject = prompt("Enter subject:", heading.textContent);
    if (newSubject === null || !newSubject.trim()) return;

    const newTeacher = prompt(
        "Enter teacher:",
        teacherInfo.textContent.replace("Teacher: ", "")
    );
    if (newTeacher === null || !newTeacher.trim()) return;

    const newRoom = prompt(
        "Enter room:",
        roomInfo.textContent.replace("Room: ", "")
    );
    if (newRoom === null || !newRoom.trim()) return;

    const oldTime = timeInfo.textContent.replace("Time: ", "");

    const match = oldTime.match(
        /(\d{1,2}:\d{2}\s[AP]M)\s*-\s*(\d{1,2}:\d{2}\s[AP]M)/i
    );

    const newStart = prompt("Enter start time:", match[1]);
    if (newStart === null) return;

    const newEnd = prompt("Enter end time:", match[2]);
    if (newEnd === null) return;

    // Update teacher email
const newTeacherEmail = prompt(
    "Enter teacher email:",
    lecture.teacher_email || ""
);

if (newTeacherEmail === null) return;

// Validate teacher email
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (
    newTeacherEmail.trim() !== "" &&
    !emailPattern.test(newTeacherEmail.trim())
) {
    alert("Please enter a valid teacher email address.");
    return;
}

// Update student section
const newSection = prompt(
    "Enter student section:",
    lecture.section || "Unassigned"
);

if (newSection === null || !newSection.trim()) {
    alert("Student section cannot be empty.");
    return;
}

    const pattern = /^\d{1,2}:\d{2}\s(AM|PM)$/i;

    if (!pattern.test(newStart) || !pattern.test(newEnd)) {
        alert("Invalid time format!");
        return;
    }

    const start = timeToMinutes(newStart.toUpperCase());
    const end = timeToMinutes(newEnd.toUpperCase());

    if (end <= start) {
        alert("End time must be later than start time!");
        return;
    }

    // Check overlapping lectures
    const otherCards = dayColumn.querySelectorAll(".class-card");

    for (const otherCard of otherCards) {

        if (otherCard === card) continue;

        const paragraph = Array.from(
            otherCard.querySelectorAll("p")
        ).find(p => p.textContent.startsWith("Time:"));

        if (!paragraph) continue;

        const timeMatch = paragraph.textContent.match(
            /(\d{1,2}:\d{2}\s[AP]M)\s*-\s*(\d{1,2}:\d{2}\s[AP]M)/i
        );

        if (!timeMatch) continue;

        const otherStart = timeToMinutes(timeMatch[1]);
        const otherEnd = timeToMinutes(timeMatch[2]);

        if (start < otherEnd && end > otherStart) {
            alert("Schedule conflict!");
            return;
        }
    }

   // Prepare updated lecture data
const updatedData = {
    subject: newSubject.trim(),
    teacher: newTeacher.trim(),
    teacher_email: newTeacherEmail.trim(),
    section: newSection.trim(),
    room: newRoom.trim(),
    day: lecture.day,
    time:
        newStart.toUpperCase() +
        " - " +
        newEnd.toUpperCase()
};

    try {

        // Update lecture in SQLite
        const response = await fetch(
            `${API_URL}/${card.dataset.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(updatedData)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to update lecture.");
        }

        // Update HTML card after successful database update
        heading.textContent = updatedData.subject;
        teacherInfo.textContent = "Teacher: " + updatedData.teacher;
        roomInfo.textContent = "Room: " + updatedData.room;
        timeInfo.textContent = "Time: " + updatedData.time;

        // Sort lectures by start time
        const cards = Array.from(dayColumn.querySelectorAll(".class-card"));

        cards.sort((a, b) => {

            const getStart = c => {
                const p = Array.from(c.querySelectorAll("p"))
                    .find(p => p.textContent.startsWith("Time:"));

                return timeToMinutes(
                    p.textContent.match(/(\d{1,2}:\d{2}\s[AP]M)/i)[1]
                );
            };

            return getStart(a) - getStart(b);

        });

        cards.forEach(c => dayColumn.appendChild(c));

        // Update dashboard
        updateClassesToday();
        updateTotalLectures();
        updateNextClass();
        updateDateTime();

        alert("Class updated successfully!");

    } catch (error) {

        console.error("Error updating lecture:", error);

        alert("Unable to update lecture: " + error.message);

    }

});


    // Create Delete Button
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete Class";
    deleteButton.className = "delete-class-btn";

    
deleteButton.addEventListener("click", async function() {

    if (!confirm("Are you sure you want to delete this class?")) {
        return;
    }

    try {

        // Delete lecture from SQLite
        const response = await fetch(
            `${API_URL}/${card.dataset.id}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to delete lecture.");
        }

        // Remove card after successful database deletion
        card.remove();

        // Update dashboard
        updateClassesToday();
        updateTotalLectures();
        updateNextClass();
        updateDateTime();

        alert("Lecture deleted successfully!");

    } catch (error) {

        console.error("Error deleting lecture:", error);

        alert("Unable to delete lecture: " + error.message);

    }

});


    // Add everything to the card
card.append(
    heading,
    teacherInfo,
    teacherEmailInfo,
    sectionInfo,
    roomInfo,
    timeInfo,
    editButton,
    deleteButton
);

    dayColumn.appendChild(card);

}

// Load Timetable from SQLite Backend
async function loadTimetable() {

    try {

        // Request lecture records from backend
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load lectures from backend.");
        }

        const timetableData = await response.json();

        // Remove existing cards and empty messages
        document.querySelectorAll(".day-column").forEach(column => {

            column.querySelectorAll(".class-card").forEach(card => {
                card.remove();
            });

            column.querySelectorAll("p").forEach(p => {

                if (
                    p.textContent.includes("No classes added yet.") ||
                    p.textContent.includes("No classes scheduled for this day.")
                ) {
                    p.remove();
                }

            });

        });

        // Restore lectures from SQLite
        timetableData.forEach(lecture => {
            createSavedLectureCard(lecture);
        });

        // Display empty-day messages
        document.querySelectorAll(".day-column").forEach(column => {

            if (column.querySelectorAll(".class-card").length === 0) {

                const message = document.createElement("p");

                message.textContent = "No classes scheduled for this day.";

                message.classList.add("empty-day-message");

                column.appendChild(message);
            }

        });

        // Update dashboard
        updateClassesToday();
        updateTotalLectures();
        updateNextClass();
        updateDateTime();

        console.log("Timetable loaded successfully from SQLite!");

    } catch (error) {

        console.error("Error loading timetable:", error);

        alert("Unable to load timetable from backend. Please check your server.");

    }

}

// Load Registered Students from SQLite
async function loadStudents(section = "") {

    try {

        // Determine API URL
        let studentsURL = "http://localhost:5000/api/students";

        // Filter by section if provided
        if (section.trim() !== "") {

            studentsURL += "/section/" + encodeURIComponent(
                section.trim()
            );

        }

        // Fetch students from backend
        const response = await fetch(studentsURL);

        if (!response.ok) {
            throw new Error("Failed to load students.");
        }

        const students = await response.json();

        // Clear existing student records
        studentsList.innerHTML = "";

        // Check if there are no registered students
        if (students.length === 0) {

            const message = document.createElement("p");

            message.textContent = "No students found.";

            studentsList.appendChild(message);

            return;
        }

        // Display each registered student
        students.forEach(student => {

            // Create student card
            const studentCard = document.createElement("div");

            studentCard.className = "student-card";

            // Student name
            const nameInfo = document.createElement("h3");

            nameInfo.textContent = student.name;

            // Student email
            const emailInfo = document.createElement("p");

            emailInfo.textContent = "Email: " + student.email;

            // Student section
            const sectionInfo = document.createElement("p");

            sectionInfo.textContent = "Section: " + student.section;

            // Create Edit button
const editButton = document.createElement("button");

editButton.textContent = "Edit";

editButton.className = "edit-student-btn";

// Edit student when button is clicked
editButton.addEventListener("click", async function() {

    // Get updated student information
    const newName = prompt(
        "Enter student name:",
        student.name
    );

    if (newName === null) {
        return;
    }

    const newEmail = prompt(
        "Enter student email:",
        student.email
    );

    if (newEmail === null) {
        return;
    }

    const newSection = prompt(
        "Enter student section:",
        student.section
    );

    if (newSection === null) {
        return;
    }

    // Validate student information
    if (
        !newName.trim() ||
        !newEmail.trim() ||
        !newSection.trim()
    ) {
        alert("All student fields are required.");
        return;
    }

    // Validate email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(newEmail.trim())) {
        alert("Please enter a valid email address.");
        return;
    }

    try {

        // Send updated student information to backend
        const response = await fetch(
            `http://localhost:5000/api/students/${student.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: newName.trim(),
                    email: newEmail.trim(),
                    section: newSection.trim()
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || "Failed to update student.");
            return;
        }

        alert("Student updated successfully!");

        // Refresh current student list
        await loadStudents(studentSectionFilter.value);

    } catch (error) {

        console.error("Student update error:", error);

        alert("Unable to connect to the backend server.");

    }

});

            // Create Delete button
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";

            deleteButton.className = "delete-student-btn";

            // Delete student when button is clicked
            deleteButton.addEventListener("click", async function() {

                const confirmDelete = confirm(
                    "Are you sure you want to delete this student?"
                );

                if (!confirmDelete) {
                    return;
                }

                try {

                    const response = await fetch(
                        `http://localhost:5000/api/students/${student.id}`,
                        {
                            method: "DELETE"
                        }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        alert(result.message || "Failed to delete student.");
                        return;
                    }

                    alert("Student deleted successfully!");

                    // Reload current student list
                    await loadStudents(studentSectionFilter.value);

                } catch (error) {

                    console.error("Student deletion error:", error);

                    alert("Unable to connect to the backend server.");

                }

            });

            // Add information and buttons to student card
studentCard.append(
    nameInfo,
    emailInfo,
    sectionInfo,
    editButton,
    deleteButton
);
            // Add card to webpage
            studentsList.appendChild(studentCard);

        });

        console.log("Registered students displayed successfully!");

    } catch (error) {

        console.error("Student loading error:", error);

        studentsList.textContent = "Unable to load students.";

    }

}

// Filter Students by Section
filterStudentsButton.addEventListener("click", function() {

    // Get entered section
    const section = studentSectionFilter.value.trim();

    // Load students from selected section
    loadStudents(section);

});

// Clear Student Section Filter
clearStudentFilterButton.addEventListener("click", function() {

    // Clear input field
    studentSectionFilter.value = "";

    // Load all registered students
    loadStudents();

});

// Convert 12-hour time into minutes
function timeToMinutes(timeText) {

    const [time, period] = timeText.split(" ");

    let [hours, minutes] = time.split(":").map(Number);

    if (period === "PM" && hours !== 12) {
        hours += 12;
    }

    if (period === "AM" && hours === 12) {
        hours = 0;
    }

    return hours * 60 + minutes;
}


// Find the Next Class
function updateNextClass() {

    const now = new Date();

    const weekdays = {
        1: "monday",
        2: "tuesday",
        3: "wednesday",
        4: "thursday",
        5: "friday"
    };

    const dayId = weekdays[now.getDay()];

    if (!dayId) {
        nextClass.textContent = "No Upcoming Class";
        return;
    }

    const currentMinutes =
        now.getHours() * 60 + now.getMinutes();

    const cards = document.querySelectorAll(
        `#${dayId} .class-card`
    );

    let upcoming = null;
    let active = null;

    cards.forEach(card => {

        const subject = card.querySelector("h4").textContent;

        const timeText = Array.from(
            card.querySelectorAll("p")
        ).find(p => p.textContent.includes("Time:"));

        if (!timeText) return;

        const match = timeText.textContent.match(
            /(\d{1,2}:\d{2}\s[AP]M)\s*-\s*(\d{1,2}:\d{2}\s[AP]M)/i
        );

        if (!match) return;

        const start = timeToMinutes(match[1]);
        const end = timeToMinutes(match[2]);

        if (currentMinutes >= start && currentMinutes < end) {
            active = subject;
            card.classList.add("active-class");
        } else {
            card.classList.remove("active-class");
        }

        if (currentMinutes < start) {

            if (!upcoming || start < upcoming.start) {
                upcoming = {
                    subject: subject,
                    start: start,
                    time: match[1]
                };
            }
        }

    });

    if (active) {
        nextClass.textContent = "In Progress: " + active;
    } else if (upcoming) {
        nextClass.textContent =
            upcoming.subject + " at " + upcoming.time;
    } else {
        nextClass.textContent = "No Upcoming Class";
    }
}


// Run immediately
updateNextClass();

// Update every minute
setInterval(updateNextClass, 60000);



// Convert 24-hour time into 12-hour display format
function formatTimeForDisplay(time) {

    let [hours, minutes] = time.split(":");

    hours = Number(hours);

    const period = hours >= 12 ? "PM" : "AM";

    hours = hours % 12 || 12;

    return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}


// Handle Add Class Form Submission
classForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    // Get form values
    const subject = document.getElementById("subject").value.trim();

    const teacher = document.getElementById("teacher").value.trim();

    const room = document.getElementById("room").value.trim();

    const day = document.getElementById("day").value;

    const startTime = document.getElementById("start-time").value;

    const endTime = document.getElementById("end-time").value;

    const teacherEmail = document.getElementById("teacher-email").value.trim();
    
    const section = document.getElementById("section").value.trim();

    // Prevent spaces-only input
if (!subject || !teacher || !room) {
    alert("Subject, teacher, and room cannot be empty or contain only spaces.");
    return;
}
// Validate subject and teacher names
const namePattern = /[a-zA-Z]/;

if (!namePattern.test(subject) || !namePattern.test(teacher)) {
    alert("Invalid input: Subject and teacher names must contain at least one letter.");
    return;
}

// Validate room name
const roomPattern = /[a-zA-Z]/;

if (!roomPattern.test(room)) {
    alert("Invalid room: Enter a valid room name, such as Lab 1 or Room 202.");
    return;
}

    // Check for duplicate lectures
const duplicateLecture = document.querySelectorAll(`#${day} .class-card`);

const isDuplicate = Array.from(duplicateLecture).some(card => {
    return (
        card.querySelector("h4").textContent.trim().toLowerCase() === subject.trim().toLowerCase() &&
        card.textContent.includes(teacher) &&
        card.textContent.includes(room) &&
        card.textContent.includes(`${startTime} - ${endTime}`)
    );
});

if (isDuplicate) {
    alert("Duplicate lecture: This lecture already exists on this day.");
    return;
}

    // Validate lecture time
    if (endTime <= startTime) {
        alert("Invalid time: End time must be later than start time.");
        return;
    }

    
    // Find the selected weekday column
    
// Find the selected weekday column
const dayId = day.toLowerCase();

const dayColumn = document.getElementById(dayId);


// Check for overlapping lectures
const existingCards = dayColumn.querySelectorAll(".class-card");

const newStart = timeToMinutes(formatTimeForDisplay(startTime));
const newEnd = timeToMinutes(formatTimeForDisplay(endTime));

let hasConflict = false;

existingCards.forEach(card => {

    const timeParagraph = Array.from(
        card.querySelectorAll("p")
    ).find(p => p.textContent.includes("Time:"));

    if (!timeParagraph) return;

    const match = timeParagraph.textContent.match(
        /(\d{1,2}:\d{2}\s[AP]M)\s*-\s*(\d{1,2}:\d{2}\s[AP]M)/i
    );

    if (!match) return;

    const existingStart = timeToMinutes(match[1]);
    const existingEnd = timeToMinutes(match[2]);

    if (newStart < existingEnd && newEnd > existingStart) {
        hasConflict = true;
    }

});

if (hasConflict) {
    alert("Schedule conflict! This lecture overlaps with an existing lecture.");
    return;
}

// Save lecture to SQLite Backend
let savedLecture;

try {

    const response = await fetch(API_URL, {

    method: "POST",

    headers: {
        "Content-Type": "application/json"
    },

    body: JSON.stringify({
        subject: subject,
        teacher: teacher,
        teacher_email: teacherEmail,
        section: section,
        room: room,
        day: dayId,
        time:
            formatTimeForDisplay(startTime) +
            " - " +
            formatTimeForDisplay(endTime)
    })

});
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Failed to save lecture.");
    }

    savedLecture = result.lecture;

} catch (error) {

    console.error("Error saving lecture:", error);

    alert("Unable to save lecture to SQLite: " + error.message);

    return;
}
    // Remove the empty-day message
    const emptyMessage = Array.from(
        dayColumn.querySelectorAll("p")
    ).find(p => p.textContent.includes("No classes added yet."));

    if (emptyMessage) {
        emptyMessage.remove();
    }

    // Create a new lecture card
    const card = document.createElement("article");

    card.className = "class-card";

    // Store SQLite database ID


card.dataset.id = savedLecture.id;

    const heading = document.createElement("h4");
    heading.textContent = subject;
// Create teacher information
const teacherInfo = document.createElement("p");
teacherInfo.textContent = "Teacher: " + teacher;

// Display teacher email
const teacherEmailInfo = document.createElement("p");
teacherEmailInfo.textContent =
    "Teacher Email: " + (teacherEmail || "Not provided");

// Display student section
const sectionInfo = document.createElement("p");
sectionInfo.textContent =
    "Section: " + (section || "Unassigned");

    const roomInfo = document.createElement("p");
    roomInfo.textContent = "Room: " + room;

    const timeInfo = document.createElement("p");
    timeInfo.textContent =
        "Time: " +
        formatTimeForDisplay(startTime) +
        " - " +
        formatTimeForDisplay(endTime);

        // Create Edit Button
const editButton = document.createElement("button");

editButton.textContent = "Edit Class";

editButton.className = "edit-class-btn";


editButton.addEventListener("click", async function() {

    // Get existing information
    const oldSubject = heading.textContent;
    const oldTeacher = teacherInfo.textContent.replace("Teacher: ", "");
    const oldRoom = roomInfo.textContent.replace("Room: ", "");
    const oldTime = timeInfo.textContent.replace("Time: ", "");

    const timeMatch = oldTime.match(
        /(\d{1,2}:\d{2}\s[AP]M)\s*-\s*(\d{1,2}:\d{2}\s[AP]M)/i
    );

    // Ask for updated information
    const newSubject = prompt("Enter subject name:", oldSubject);
    if (newSubject === null || !newSubject.trim()) return;

    const newTeacher = prompt("Enter teacher name:", oldTeacher);
    if (newTeacher === null || !newTeacher.trim()) return;

    const newRoom = prompt("Enter room:", oldRoom);
    if (newRoom === null || !newRoom.trim()) return;

    const newStartTime = prompt(
        "Enter start time (example: 09:30 AM):",
        timeMatch[1]
    );
    if (newStartTime === null) return;

    const newEndTime = prompt(
        "Enter end time (example: 10:30 AM):",
        timeMatch[2]
    );
    if (newEndTime === null) return;

    // Validate time format
    const timePattern = /^\d{1,2}:\d{2}\s(AM|PM)$/i;

    if (
        !timePattern.test(newStartTime) ||
        !timePattern.test(newEndTime)
    ) {
        alert("Invalid time format! Use 09:30 AM format.");
        return;
    }

    // Convert time into minutes
    const start = timeToMinutes(newStartTime.toUpperCase());
    const end = timeToMinutes(newEndTime.toUpperCase());

    if (end <= start) {
        alert("End time must be later than start time!");
        return;
    }

    // Check conflicts with other lectures
    const otherCards = dayColumn.querySelectorAll(".class-card");

    for (const otherCard of otherCards) {

        if (otherCard === card) continue;

        const otherTime = Array.from(
            otherCard.querySelectorAll("p")
        ).find(p => p.textContent.includes("Time:"));

        if (!otherTime) continue;

        const match = otherTime.textContent.match(
            /(\d{1,2}:\d{2}\s[AP]M)\s*-\s*(\d{1,2}:\d{2}\s[AP]M)/i
        );

        if (!match) continue;

        const otherStart = timeToMinutes(match[1]);
        const otherEnd = timeToMinutes(match[2]);

        if (start < otherEnd && end > otherStart) {
            alert("Schedule conflict with another lecture!");
            return;
        }
    }

    // Prepare updated lecture data
    const updatedData = {
        subject: newSubject.trim(),
        teacher: newTeacher.trim(),
        room: newRoom.trim(),
        day: dayId,
        time:
            newStartTime.toUpperCase() +
            " - " +
            newEndTime.toUpperCase()
    };

    try {

        // Update lecture in SQLite
        const response = await fetch(
            `${API_URL}/${card.dataset.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(updatedData)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to update lecture.");
        }

        // Update HTML after successful database update
heading.textContent = updatedData.subject;
teacherInfo.textContent = "Teacher: " + updatedData.teacher;

// Update teacher email
teacherEmailInfo.textContent =
    "Teacher Email: " + (updatedData.teacher_email || "Not provided");

// Update student section
sectionInfo.textContent =
    "Section: " + (updatedData.section || "Unassigned");

roomInfo.textContent = "Room: " + updatedData.room;
timeInfo.textContent = "Time: " + updatedData.time;

        // Sort lectures again
        const allCards = Array.from(
            dayColumn.querySelectorAll(".class-card")
        );

        allCards.sort((a, b) => {

            const getStart = currentCard => {

                const paragraph = Array.from(
                    currentCard.querySelectorAll("p")
                ).find(p => p.textContent.includes("Time:"));

                const match = paragraph.textContent.match(
                    /(\d{1,2}:\d{2}\s[AP]M)/i
                );

                return timeToMinutes(match[1]);
            };

            return getStart(a) - getStart(b);
        });

        allCards.forEach(currentCard => {
            dayColumn.appendChild(currentCard);
        });

        // Update dashboard
        updateClassesToday();
        updateTotalLectures();
        updateNextClass();
        updateDateTime();

        alert("Class updated successfully!");

    } catch (error) {

        console.error("Error updating lecture:", error);

        alert("Unable to update lecture: " + error.message);

    }

});


    // Create Delete Button
const deleteButton = document.createElement("button");

deleteButton.textContent = "Delete Class";

deleteButton.className = "delete-class-btn";


// Add information to the lecture card
card.append(
    heading,
    teacherInfo,
    roomInfo,
    timeInfo,
    editButton,
    deleteButton
);


// Delete lecture when button is clicked
deleteButton.addEventListener("click", async function() {

    const confirmDelete = confirm(
        "Are you sure you want to delete this class?"
    );

    if (!confirmDelete) {
        return;
    }

    try {

        // Delete lecture from SQLite
        const response = await fetch(
            `${API_URL}/${card.dataset.id}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to delete lecture.");
        }

        // Remove card after successful database deletion
        card.remove();

        // Update dashboard
        updateClassesToday();
        updateTotalLectures();
        updateNextClass();
        updateDateTime();

        alert("Lecture deleted successfully!");

    } catch (error) {

        console.error("Error deleting lecture:", error);

        alert("Unable to delete lecture: " + error.message);

    }

});


    // Add card to the selected weekday
    // Add the new lecture card
dayColumn.appendChild(card);


// Sort all lectures by start time
const allCards = Array.from(
    dayColumn.querySelectorAll(".class-card")
);

allCards.sort((a, b) => {

    const getStartTime = (card) => {

        const timeParagraph = Array.from(
            card.querySelectorAll("p")
        ).find(p => p.textContent.includes("Time:"));

        const match = timeParagraph.textContent.match(
            /(\d{1,2}:\d{2}\s[AP]M)/i
        );

        return timeToMinutes(match[1]);
    };

    return getStartTime(a) - getStartTime(b);

});

allCards.forEach(card => {
    dayColumn.appendChild(card);
});

    // Reset form
    classForm.reset();

    
// Update dashboard
updateClassesToday();
updateTotalLectures();
updateNextClass();
updateDateTime();

alert("Class added successfully!");

});

// Register Student
studentForm.addEventListener("submit", async function(event) {

    // Prevent page refresh
    event.preventDefault();

    // Get student information
    const studentName = document.getElementById("student-name").value.trim();
    const studentEmail = document.getElementById("student-email").value.trim();
    const studentSection = document.getElementById("student-section").value.trim();

    // Validate student information
    if (!studentName || !studentEmail || !studentSection) {
        alert("Please fill in all student fields.");
        return;
    }
// Send student information to backend
try {

    const response = await fetch(
        "http://localhost:5000/api/students",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: studentName,
                email: studentEmail,
                section: studentSection
            })
        }
    );

    const result = await response.json();

    if (!response.ok) {
        alert(result.message || "Failed to register student.");
        return;
    }

    // Show success message
alert("Student registered successfully!");

// Clear registration form
studentForm.reset();

// Refresh registered students list
await loadStudents();
} catch (error) {

    console.error("Student registration error:", error);

    alert("Unable to connect to the backend server.");

}

});

// Search Lectures
// Search and Filter Lectures

function filterTimetable() {

    const searchText = searchClass.value.toLowerCase().trim();

    const selectedDay = filterDay.value;

    const dayColumns = document.querySelectorAll(".day-column");

    let totalMatches = 0;

    dayColumns.forEach(column => {

        // Filter by selected day
        if (selectedDay !== "all" && column.id !== selectedDay) {
            column.style.display = "none";
            return;
        }

        column.style.display = "";

        // Search inside selected day
        const cards = column.querySelectorAll(".class-card");

        cards.forEach(card => {

            const cardText = card.textContent.toLowerCase();

            if (cardText.includes(searchText)) {
                card.style.display = "";
                totalMatches++;
            }
            else {
                card.style.display = "none";
            }

        });

    });

    // Display no results message
    let noResults = document.getElementById("no-results-message");

    if (totalMatches === 0 && searchText !== "") {

        if (!noResults) {

            noResults = document.createElement("p");

            noResults.id = "no-results-message";

            noResults.className = "no-results-message";

            noResults.textContent = "No matching lectures found.";

            document.getElementById("timetable").appendChild(noResults);
        }

    } else {

        if (noResults) {
            noResults.remove();
        }

    }

}


// Search event
searchClass.addEventListener("input", filterTimetable);


// Day filter event
filterDay.addEventListener("change", filterTimetable);

// Clear Search and Filters
clearFilters.addEventListener("click", function() {

    // Clear search text
    searchClass.value = "";

    // Reset day selection
    filterDay.value = "all";

    // Restore complete timetable
    filterTimetable();

});

// Initialize Timetable from SQLite
loadTimetable();

// Load registered students from SQLite
loadStudents();



// Check Backend Connection
async function checkBackendConnection() {
    try {
        const response = await fetch("http://localhost:5000/");

        if (!response.ok) {
            throw new Error("Backend request failed");
        }

        const data = await response.json();

        console.log("Backend connected successfully!");
        console.log(data.message);

    } catch (error) {
        console.error("Backend connection failed:", error.message);
    }
}

checkBackendConnection();
