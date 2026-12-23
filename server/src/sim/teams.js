// Fictional teams and squads only (no real players or teams).
export const TEAMS = {
  "Coastal Royals": [
    "Aarav Nair",
    "Rohan Kulkarni",
    "Devansh Menon",
    "Kabir Deshmukh",
    "Vikramaditya Rao",
    "Ishaan Shetty",
    "Tanmay Joshi",
    "Nikhil Verma",
    "Siddharth Iyer",
    "Arjun Pillai",
    "Manav Bhat"
  ],
  "Deccan Strikers": [
    "Karthik Reddy",
    "Pranav Naidu",
    "Raghav Sharma",
    "Surya Malhotra",
    "Adithya Varma",
    "Harshvardhan Gill",
    "Varun Choudhary",
    "Deepak Patil",
    "Neeraj Saxena",
    "Omkar Sawant",
    "Yashwant Rao"
  ]
};

export const TEAM_A = "Coastal Royals";
export const TEAM_B = "Deccan Strikers";

// Bowlers rotate from the tail-end/all-rounder slots (indices 6..10).
export function getBowlerForOver(bowlingTeam, overNum) {
  const squad = TEAMS[bowlingTeam];
  const bowlerPool = squad.slice(6, 11);
  return bowlerPool[(overNum - 1) % bowlerPool.length];
}
