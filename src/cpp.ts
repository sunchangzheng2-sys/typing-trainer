export const cppSections = [
  {
    title: '数据结构',
    templates: [
      {
        title: '单链表反转',
        text: `struct Node {
    int value;
    Node* next;
};

Node* reverse(Node* head) {
    Node* prev = nullptr;
    while (head) {
        Node* next = head->next;
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}`,
      },
      {
        title: '栈 · 括号匹配',
        text: `#include <stack>
#include <string>

bool balanced(const std::string& s) {
    std::stack<char> opens;
    for (char c : s) {
        if (c == '(') {
            opens.push(c);
        } else if (c == ')') {
            if (opens.empty()) return false;
            opens.pop();
        }
    }
    return opens.empty();
}`,
      },
      {
        title: '并查集',
        text: `#include <numeric>
#include <utility>
#include <vector>

struct DSU {
    std::vector<int> parent;
    std::vector<int> size;

    explicit DSU(int n) : parent(n), size(n, 1) {
        std::iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    void unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return;
        if (size[a] < size[b]) std::swap(a, b);
        parent[b] = a;
        size[a] += size[b];
    }
};`,
      },
      {
        title: '树状数组',
        text: `#include <vector>

struct Fenwick {
    std::vector<long long> tree;

    explicit Fenwick(int n) : tree(n + 1) {}

    // Index i is in [0, n).
    void add(int i, long long delta) {
        for (++i; i < static_cast<int>(tree.size()); i += i & -i) {
            tree[i] += delta;
        }
    }

    // Sum of [0, end), with 0 <= end <= n.
    long long prefix(int end) const {
        long long sum = 0;
        for (int i = end; i > 0; i -= i & -i) {
            sum += tree[i];
        }
        return sum;
    }
};`,
      },
    ],
  },
  {
    title: '算法',
    templates: [
      {
        title: '二分查找',
        text: `#include <vector>

int first_ge(const std::vector<int>& a, int x) {
    int left = 0;
    int right = static_cast<int>(a.size());
    while (left < right) {
        int mid = left + (right - left) / 2;
        if (a[mid] < x) left = mid + 1;
        else right = mid;
    }
    return left;
}`,
      },
      {
        title: '前缀和',
        text: `#include <cstddef>
#include <vector>

std::vector<long long> prefix_sum(const std::vector<int>& a) {
    std::vector<long long> sum(a.size() + 1);
    for (std::size_t i = 0; i < a.size(); ++i) {
        sum[i + 1] = sum[i] + a[i];
    }
    return sum;
}`,
      },
      {
        title: '广度优先搜索',
        text: `#include <queue>
#include <vector>

std::vector<int> bfs(const std::vector<std::vector<int>>& graph,
                     int start) {
    std::vector<int> dist(graph.size(), -1);
    std::queue<int> queue;
    dist[start] = 0;
    queue.push(start);
    while (!queue.empty()) {
        int u = queue.front();
        queue.pop();
        for (int v : graph[u]) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1;
            queue.push(v);
        }
    }
    return dist;
}`,
      },
      {
        title: 'KMP · 前缀表',
        text: `#include <cstddef>
#include <string>
#include <vector>

std::vector<int> prefix_table(const std::string& pattern) {
    std::vector<int> pi(pattern.size());
    for (std::size_t i = 1; i < pattern.size(); ++i) {
        int j = pi[i - 1];
        while (j > 0 && pattern[i] != pattern[j]) {
            j = pi[j - 1];
        }
        if (pattern[i] == pattern[j]) ++j;
        pi[i] = j;
    }
    return pi;
}`,
      },
    ],
  },
];

export const cppTemplates = cppSections.flatMap(section => section.templates);
