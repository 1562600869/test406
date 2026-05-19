#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import http.server
import socketserver
import json
import os
import subprocess
import tempfile
import time
import threading
import urllib.parse
import sys
import traceback
import signal
from io import BytesIO

PORT = 8083
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
TEMPLATE_DIR = os.path.join(BASE_DIR, "templates")

lock = threading.Lock()

problems = [
    {
        "id": 1,
        "title": "两数之和",
        "description": "给定一个整数数组 nums 和一个整数目标值 target，请你在该数组中找出和为目标值 target 的那两个整数，并返回它们的数组下标。\n\n你可以假设每种输入只会对应一个答案。但是，数组中同一个元素在答案里不能重复出现。\n\n你可以按任意顺序返回答案。",
        "difficulty": "简单",
        "tags": ["数组", "哈希表"],
        "test_cases": [
            {"input": "[2,7,11,15]\n9", "expected": "[0, 1]", "is_public": True},
            {"input": "[3,2,4]\n6", "expected": "[1, 2]", "is_public": True},
            {"input": "[3,3]\n6", "expected": "[0, 1]", "is_public": False}
        ],
        "solution": "def two_sum(nums, target):\n    num_map = {}\n    for i, num in enumerate(nums):\n        complement = target - num\n        if complement in num_map:\n            return [num_map[complement], i]\n        num_map[num] = i\n    return []\n\nnums = eval(input())\ntarget = int(input())\nprint(two_sum(nums, target))",
        "time_limit": 1,
        "memory_limit": 128
    },
    {
        "id": 2,
        "title": "反转字符串",
        "description": "编写一个函数，其作用是将输入的字符串反转过来。输入字符串以字符数组 s 的形式给出。\n\n不要给另外的数组分配额外的空间，你必须原地修改输入数组、使用 O(1) 的额外空间解决这一问题。",
        "difficulty": "简单",
        "tags": ["字符串", "双指针"],
        "test_cases": [
            {"input": '["h","e","l","l","o"]', "expected": '["o", "l", "l", "e", "h"]', "is_public": True},
            {"input": '["H","a","n","n","a","h"]', "expected": '["h", "a", "n", "n", "a", "H"]', "is_public": False}
        ],
        "solution": "s = eval(input())\ns.reverse()\nprint(s)",
        "time_limit": 1,
        "memory_limit": 64
    },
    {
        "id": 3,
        "title": "斐波那契数",
        "description": "斐波那契数，通常用 F(n) 表示，形成的序列称为斐波那契数列。该数列由 0 和 1 开始，后面的每一项数字都是前面两项数字的和。也就是：\n\nF(0) = 0，F(1) = 1\nF(n) = F(n - 1) + F(n - 2)，其中 n > 1\n\n给你 n ，请计算 F(n) 。",
        "difficulty": "简单",
        "tags": ["数学", "动态规划"],
        "test_cases": [
            {"input": "2", "expected": "1", "is_public": True},
            {"input": "3", "expected": "2", "is_public": True},
            {"input": "4", "expected": "3", "is_public": False},
            {"input": "10", "expected": "55", "is_public": False}
        ],
        "solution": "n = int(input())\nif n <= 1:\n    print(n)\nelse:\n    a, b = 0, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    print(b)",
        "time_limit": 1,
        "memory_limit": 64
    },
    {
        "id": 4,
        "title": "有效的括号",
        "description": "给定一个只包括 '('，')'，'{'，'}'，'['，']' 的字符串 s ，判断字符串是否有效。\n\n有效字符串需满足：\n1. 左括号必须用相同类型的右括号闭合。\n2. 左括号必须以正确的顺序闭合。\n3. 每个右括号都有一个对应的相同类型的左括号。",
        "difficulty": "简单",
        "tags": ["栈", "字符串"],
        "test_cases": [
            {"input": "()", "expected": "True", "is_public": True},
            {"input": "()[]{}", "expected": "True", "is_public": True},
            {"input": "(]", "expected": "False", "is_public": True},
            {"input": "([)]", "expected": "False", "is_public": False},
            {"input": "{[]}", "expected": "True", "is_public": False}
        ],
        "solution": "s = input().strip()\nstack = []\nmapping = {')': '(', '}': '{', ']': '['}\nfor char in s:\n    if char in mapping:\n        top = stack.pop() if stack else '#'\n        if mapping[char] != top:\n            print(False)\n            exit()\n    else:\n        stack.append(char)\nprint(len(stack) == 0)",
        "time_limit": 1,
        "memory_limit": 64
    },
    {
        "id": 5,
        "title": "最大子数组和",
        "description": "给你一个整数数组 nums ，请你找出一个具有最大和的连续子数组（子数组最少包含一个元素），返回其最大和。\n\n子数组是数组中的一个连续部分。",
        "difficulty": "中等",
        "tags": ["数组", "动态规划", "分治"],
        "test_cases": [
            {"input": "[-2,1,-3,4,-1,2,1,-5,4]", "expected": "6", "is_public": True},
            {"input": "[1]", "expected": "1", "is_public": True},
            {"input": "[5,4,-1,7,8]", "expected": "23", "is_public": False}
        ],
        "solution": "nums = eval(input())\nmax_sum = current = nums[0]\nfor num in nums[1:]:\n    current = max(num, current + num)\n    max_sum = max(max_sum, current)\nprint(max_sum)",
        "time_limit": 1,
        "memory_limit": 128
    },
    {
        "id": 6,
        "title": "爬楼梯",
        "description": "假设你正在爬楼梯。需要 n 阶你才能到达楼顶。\n\n每次你可以爬 1 或 2 个台阶。你有多少种不同的方法可以爬到楼顶呢？",
        "difficulty": "简单",
        "tags": ["动态规划", "数学"],
        "test_cases": [
            {"input": "2", "expected": "2", "is_public": True},
            {"input": "3", "expected": "3", "is_public": True},
            {"input": "5", "expected": "8", "is_public": False}
        ],
        "solution": "n = int(input())\nif n <= 2:\n    print(n)\nelse:\n    a, b = 1, 2\n    for _ in range(3, n + 1):\n        a, b = b, a + b\n    print(b)",
        "time_limit": 1,
        "memory_limit": 64
    }
]

submissions = []
submissions_index = {}
discussions = {}
users = {}
user_ac_problems = {}

for p in problems:
    discussions[p["id"]] = []


def run_code(code, test_input, time_limit):
    with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
        f.write(code)
        temp_file = f.name
    
    try:
        start_time = time.time()
        proc = subprocess.Popen(
            [sys.executable, temp_file],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            preexec_fn=os.setsid
        )
        
        try:
            stdout, stderr = proc.communicate(input=test_input, timeout=time_limit)
            exec_time = (time.time() - start_time) * 1000
            
            if proc.returncode != 0:
                return "RE", stderr.strip(), exec_time
            
            output = stdout.strip()
            return "OK", output, exec_time
            
        except subprocess.TimeoutExpired:
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
            except:
                proc.kill()
            proc.communicate()
            return "TLE", "", time_limit * 1000
            
    except Exception as e:
        return "CE", str(e), 0
    finally:
        try:
            os.unlink(temp_file)
        except:
            pass


def check_code(code, problem):
    results = []
    for i, tc in enumerate(problem["test_cases"]):
        is_public = tc.get("is_public", True)
        status, output, exec_time = run_code(code, tc["input"], problem["time_limit"])
        if status == "OK":
            if output.strip() == tc["expected"].strip():
                if is_public:
                    results.append({"case": i + 1, "status": "PASS", "time": exec_time, "is_public": True})
                else:
                    results.append({"case": i + 1, "status": "PASS", "time": exec_time, "is_public": False})
            else:
                if is_public:
                    results.append({"case": i + 1, "status": "WA", "time": exec_time, 
                                   "input": tc["input"], "expected": tc["expected"], "actual": output,
                                   "is_public": True})
                else:
                    results.append({"case": i + 1, "status": "WA", "time": exec_time,
                                   "is_public": False, "hidden": True})
                break
        else:
            if is_public:
                results.append({"case": i + 1, "status": status, "time": exec_time, "error": output,
                               "is_public": True})
            else:
                results.append({"case": i + 1, "status": status, "time": exec_time,
                               "is_public": False, "hidden": True})
            break
    
    all_pass = all(r["status"] == "PASS" for r in results)
    final_status = "AC" if all_pass else results[-1]["status"]
    total_time = sum(r["time"] for r in results)
    
    return final_status, results, total_time


def get_user_ac_count(username):
    return len(user_ac_problems.get(username, set()))


def get_user_last_ac_time(username):
    ac_set = user_ac_problems.get(username, set())
    if not ac_set:
        return 0
    index_key = (username, "AC")
    ac_submissions = submissions_index.get(index_key, [])
    if not ac_submissions:
        return 0
    times = [sub["timestamp"] for sub in ac_submissions if sub["problem_id"] in ac_set]
    return max(times) if times else 0


class RequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        pass

    def send_json(self, data, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def send_html(self, content, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(content.encode('utf-8'))

    def send_file(self, filepath):
        if os.path.exists(filepath):
            with open(filepath, 'rb') as f:
                content = f.read()
            ext = os.path.splitext(filepath)[1]
            content_type = {
                '.html': 'text/html; charset=utf-8',
                '.css': 'text/css; charset=utf-8',
                '.js': 'application/javascript; charset=utf-8',
                '.json': 'application/json; charset=utf-8'
            }.get(ext, 'application/octet-stream')
            
            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.end_headers()
            self.wfile.write(content)
        else:
            self.send_response(404)
            self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        if path == '/' or path == '/index.html':
            self.send_file(os.path.join(TEMPLATE_DIR, 'index.html'))
        elif path == '/problem':
            self.send_file(os.path.join(TEMPLATE_DIR, 'problem.html'))
        elif path == '/submissions':
            self.send_file(os.path.join(TEMPLATE_DIR, 'submissions.html'))
        elif path == '/discussions':
            self.send_file(os.path.join(TEMPLATE_DIR, 'discussions.html'))
        elif path == '/ranking':
            self.send_file(os.path.join(TEMPLATE_DIR, 'ranking.html'))
        elif path.startswith('/static/'):
            self.send_file(os.path.join(BASE_DIR, path.lstrip('/')))
        elif path == '/api/problems':
            self.send_json(problems)
        elif path == '/api/problem':
            pid = int(query.get('id', [0])[0])
            problem = next((p for p in problems if p["id"] == pid), None)
            if problem:
                problem_data = {k: v for k, v in problem.items() if k not in ['solution', 'test_cases']}
                problem_data['test_cases_count'] = len(problem['test_cases'])
                self.send_json(problem_data)
            else:
                self.send_json({"error": "Problem not found"}, 404)
        elif path == '/api/submissions':
            username = query.get('username', [''])[0]
            user_subs = [s for s in submissions if s["username"] == username]
            for s in user_subs:
                problem = next((p for p in problems if p["id"] == s["problem_id"]), None)
                s["problem_title"] = problem["title"] if problem else "Unknown"
            self.send_json(user_subs[::-1])
        elif path == '/api/discussions':
            pid = int(query.get('id', [0])[0])
            username = query.get('username', [''])[0]
            has_ac = pid in user_ac_problems.get(username, set())
            self.send_json({
                "discussions": discussions.get(pid, []),
                "can_view": has_ac
            })
        elif path == '/api/ranking':
            user_stats = []
            for user in users.keys():
                ac_count = get_user_ac_count(user)
                if ac_count > 0:
                    user_stats.append({
                        "username": user,
                        "ac_count": ac_count,
                        "last_ac_time": get_user_last_ac_time(user)
                    })
            user_stats.sort(key=lambda x: (-x["ac_count"], x["last_ac_time"]))
            self.send_json(user_stats)
        elif path == '/api/user/ac':
            username = query.get('username', [''])[0]
            self.send_json(list(user_ac_problems.get(username, set())))
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')
        
        try:
            data = json.loads(body) if body else {}
        except:
            data = {}

        if path == '/api/submit':
            username = data.get('username', 'anonymous')
            pid = data.get('problem_id', 0)
            code = data.get('code', '')

            with lock:
                users[username] = True

            problem = next((p for p in problems if p["id"] == pid), None)
            if not problem:
                self.send_json({"error": "Problem not found"}, 404)
                return

            status, results, total_time = check_code(code, problem)

            submission = {
                "id": len(submissions) + 1,
                "username": username,
                "problem_id": pid,
                "code": code,
                "status": status,
                "results": results,
                "exec_time": total_time,
                "timestamp": int(time.time())
            }

            with lock:
                submissions.append(submission)
                index_key = (username, status)
                if index_key not in submissions_index:
                    submissions_index[index_key] = []
                submissions_index[index_key].append(submission)
                if status == "AC":
                    if username not in user_ac_problems:
                        user_ac_problems[username] = set()
                    user_ac_problems[username].add(pid)

            self.send_json({
                "submission_id": submission["id"],
                "status": status,
                "results": results,
                "exec_time": total_time
            })

        elif path == '/api/discussion/add':
            username = data.get('username', 'anonymous')
            pid = data.get('problem_id', 0)
            content = data.get('content', '')

            if pid not in user_ac_problems.get(username, set()):
                self.send_json({"error": "You need to AC this problem first"}, 403)
                return

            discussion = {
                "id": len(discussions.get(pid, [])) + 1,
                "username": username,
                "content": content,
                "timestamp": int(time.time())
            }

            with lock:
                if pid not in discussions:
                    discussions[pid] = []
                discussions[pid].append(discussion)

            self.send_json({"success": True, "discussion": discussion})

        elif path == '/api/register':
            username = data.get('username', '')
            if not username:
                self.send_json({"error": "Username required"}, 400)
                return
            with lock:
                users[username] = True
                if username not in user_ac_problems:
                    user_ac_problems[username] = set()
            self.send_json({"success": True})

        else:
            self.send_response(404)
            self.end_headers()


def main():
    os.makedirs(STATIC_DIR, exist_ok=True)
    os.makedirs(os.path.join(STATIC_DIR, 'css'), exist_ok=True)
    os.makedirs(os.path.join(STATIC_DIR, 'js'), exist_ok=True)
    os.makedirs(TEMPLATE_DIR, exist_ok=True)

    with socketserver.ThreadingTCPServer(("", PORT), RequestHandler) as httpd:
        print(f"Server running at http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    main()
